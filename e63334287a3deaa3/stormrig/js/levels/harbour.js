/*
 * Chapter 4, False Light (the coast, storm). The harbour crew are hanging over the water in a fish cage, and somebody cuts the rope;
 * six Wreckers, all at once; the square; three gunboats; the Marigold held off the Teeth by hand; the false light chased out through
 * the stacks to whoever is holding it. Then the Penny Light goes out with the whole fleet running for home, and there is one good lamp
 * left on the island: the one in the rig.
 *   save points: 0 the quay · 1 the square · 2 the gunboats · 3 the ferry · 4 the chase · 5 the Penny Light · 6 the boathouse
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, Lv = SR.Levels, PI = Math.PI, HPI = PI / 2, Tl = Lv.tools, tween = Tl.tween, shot = Tl.shot, drift = Tl.drift, head = Tl.head, face = Tl.face, over = Tl.over, pair = Tl.pair, scene = Lv.scene, K = Lv.coast;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); }, P0 = vec(0, 0, 0), P1 = vec(0, 0, 0), P2 = vec(0, 0, 0), P3 = vec(0, 0, 0), P4 = vec(0, 0, 0), ONE = vec(1, 1, 1), eu = new T.Euler(0, 0, 0, 'YXZ');
  // a shot that moves while what it looks at moves too
  function follow(p0, p1, a, sec, fov) { var t0 = G.time, p = vec(0, 0, 0); shot(function () { return p.lerpVectors(p0, p1, M.smooth((G.time - t0) / sec)); }, a, fov); }
  var sea = function (x, z) { return SR.Water.height(x, z); }, music = function (n, f) { if (SR.Audio) SR.Audio.music(n, f); }, heat = function (k) { if (SR.Audio) SR.Audio.heat(k); };

  var CHIP = {};   // a piece of the broken lens: made once, whatever happens

  // ================================================================== things afloat that a script steers
  // h.p, h.yaw: set by whoever steers it. It rides the swell by itself, and is drawn between one step and the next. h.at(x, y, z, out): a place on her, as
  // she is in this step, or, while a picture is being drawn, as she is in that picture
  function Hull(L, name, x, z, yaw, len, wide) {
    var g = SR.Mat.make(L.lv, name), h = { g: g, p: vec(x, 0, z), pp: vec(x, 0, z), last: vec(x, 0, z), yaw: yaw, q: new T.Quaternion(), pq: new T.Quaternion(), M: new T.Matrix4(), D: new T.Matrix4(), crew: [], n: 0, rl: 0, pt: 0, heel: 0, trim: 0, on: true }; L.root.add(g);
    h.step = function (dt) {
      h.pp.copy(Math.abs(h.p.x - h.last.x) + Math.abs(h.p.z - h.last.z) > 6 ? h.p : h.last); h.pq.copy(h.q); h.n++; var s = Math.sin(h.yaw), c = Math.cos(h.yaw), l = len * .35, a = sea(h.p.x + s * l, h.p.z + c * l), b = sea(h.p.x - s * l, h.p.z - c * l), e = sea(h.p.x + c * wide, h.p.z - s * wide), f = sea(h.p.x - c * wide, h.p.z + s * wide), k = 1 - Math.exp(-dt * 34 / len);
      h.p.y += ((a + b) / 2 - h.p.y) * k; h.pt += (Math.atan2(b - a, 2 * l) * .8 + h.trim - h.pt) * k; h.rl += (Math.atan2(e - f, 2 * wide) * .55 + h.heel - h.rl) * k; h.q.setFromEuler(eu.set(h.pt, h.yaw, h.rl)); h.M.compose(h.p, h.q, ONE); h.last.copy(h.p); h.crew.forEach(function (f) { f(); });
    };
    h.draw = function (al) { g.position.lerpVectors(h.pp, h.p, al); g.quaternion.slerpQuaternions(h.pq, h.q, al); h.D.compose(g.position, g.quaternion, ONE); var v = Math.hypot(h.p.x - h.pp.x, h.p.z - h.pp.z) * 60; if (h.wake || v > 1) { h.wake = h.wake || SR.Wake.boat(len, wide); h.wake.at(g.position.x, g.position.z, h.yaw, g.visible && v < 200 ? v : 0); } };
    h.at = function (x, y, z, out) { return out.set(x, y, z).applyMatrix4(G.drawing ? h.D : h.M); };
    h.put = function (x, z, w) { h.p.set(x, sea(x, z), z); if (w != null) h.yaw = w; h.step(1); h.pp.copy(h.p); h.pq.copy(h.q); h.D.copy(h.M); h.crew.forEach(function (f) { f(); }); };
    h.end = function () { g.removeFromParent(); if (h.wake) h.wake.end(); }; h.put(x, z); return h;
  }
  // somebody standing on a deck (its planks are at y: the feet must not go looking for the sea bed under it): carried by it, in the same step as it, still able to look about and talk
  function aboard(m, h, x, y, z, yaw) { var n = -1; m.a.noFootIK = true; h.crew.push(function () { m.pp.copy(m.pos); h.at(x, y, z, m.pos); }); m.step = function (dt) { m.t += dt; if (n === h.n) m.pp.copy(m.pos); n = h.n; m.brain(m, dt); m.path = null; m.yaw = m.want = h.yaw + yaw; m.speed = 0; m.vel.set(0, 0, 0); m.c.copy(m.pos).setY(m.pos.y + .95); m.aim.copy(m.pos).setY(m.pos.y + 1.3); }; h.at(x, y, z, m.pos); m.step(1 / 60); m.pp.copy(m.pos); m.a._fresh = 3; return m; }

  // ================================================================== made here, in the machines' own paint
  var WOOD = { 0: { c: 0x6e4c2d, r: .82, k: 0, w: .7, u: 0x94744c }, 1: { c: 0x8d7852, r: .96, k: 0, w: .2, u: 0xa8946c, p: 2 }, 9: { c: 0x33373b, r: .6 }, 10: { c: 0x74382a, r: .7, k: 0 } }, bar = SR.Rig.bar, box = function (w, h, d, z, x, y, l, a, b, c) { return [new T.BoxGeometry(w, h, d), z, x, y, l, a, b, c, .5]; };
  function made(parts, key) { var mt = made.m || (made.m = SR.Rig.material({ coat: false, dirt: .55, key: 'w', zones: WOOD })); mt.userData.keep = true; mt.userData.u.uWet = SR.R.wet; var m = new T.Mesh(SR.Rig.bake(parts), mt); m.castShadow = m.receiveShadow = true; return m; }
  K.follow = follow; K.Hull = Hull; K.aboard = aboard; K.made = made; K.box = box;
  // Sheerlegs: two spars lashed at the top and leaning out over the harbour, a winch at the foot, and what the Wreckers have hung from them
  function Sheers(L, x, z) {
    var Q = 3.2, g = new T.Group(), o = [], i, H = vec(0, 26.2, -12.65), p = []; g.position.set(x, Q, z); L.root.add(g);
    [1, -1].forEach(function (k) { p.push(bar(vec(5.4 * k, .2, 0), vec(-.5 * k, 28.6, -13.8), .34, .20, 0, 10), box(1.1, .3, 1.1, 9, 5.4 * k, .15, 0), bar(H, vec(4.2 * k, .15, 12.2), .035, .035, 1, 5), box(.5, .3, .5, 9, 4.2 * k, .15, 12.2)); for (i = 0; i < 5; i++) { var u = .2 + i * .15, q = vec(5.4 * k - 5.9 * k * u, .2 + 28.4 * u, -13.8 * u); p.push([new T.TorusGeometry(.34 - .11 * u, .05, 5, 12), 1, q.x, q.y, q.z, new T.Quaternion().setFromUnitVectors(vec(0, 0, 1), vec(-5.9 * k, 28.4, -13.8).normalize()), 0, 0, .1]); } });
    p.push(bar(vec(-4.0, 10.4, -4.97), vec(4.0, 10.4, -4.97), .15, .15, 0, 8), [new T.TorusGeometry(.36, .13, 6, 14), 1, H.x, H.y, H.z, 1.2, 0, 0, .1], [new T.TorusGeometry(.42, .10, 6, 14), 1, H.x, H.y + .25, H.z, 1.0, 0, .3, .1], box(.34, .8, .26, 9, 0, 25.2, -12.65)); [1, -1].forEach(function (k) { p.push(bar(vec(1.05 * k, 0, 4.1), vec(1.05 * k, 1.35, 4.6), .06, .06, 9, 6), bar(vec(1.05 * k, 0, 5.1), vec(1.05 * k, 1.35, 4.6), .06, .06, 9, 6), bar(vec(1.05 * k, 1.1, 4.6), vec(1.32 * k, 1.1, 4.6), .035, .035, 3, 6), bar(vec(1.32 * k, 1.1, 4.6), vec(1.32 * k, 1.1 + .42 * k, 4.6), .035, .035, 3, 6), bar(vec(1.32 * k, 1.1 + .42 * k, 4.6), vec(1.66 * k, 1.1 + .42 * k, 4.6), .035, .035, 0, 6)); });
    p.push([new T.CylinderGeometry(.24, .24, 2.1, 12), 9, 0, 1.1, 4.6, 0, 0, HPI, .5], [new T.CylinderGeometry(.36, .36, 1.3, 14), 1, 0, 1.1, 4.6, 0, 0, HPI, .1], [new T.CylinderGeometry(.52, .52, .06, 16), 10, .74, 1.1, 4.6, 0, 0, HPI, .8], [new T.CylinderGeometry(.52, .52, .06, 16), 10, -.74, 1.1, 4.6, 0, 0, HPI, .8]); g.add(made(p)); W.addBox({ x: x + 5.4, z: z, y0: Q, y1: Q + 5, hx: .4, hz: .4, mat: 'wood' }); W.addBox({ x: x - 5.4, z: z, y0: Q, y1: Q + 5, hx: .4, hz: .4, mat: 'wood' }); W.addBox({ x: x, z: z + 4.6, y0: Q, y1: Q + 1.5, hx: 1.1, hz: .5, mat: 'metal', cover: 1 });
    // the running rope: drum to head, head to cage
    var rope = made([[new T.CylinderGeometry(.045, .045, 1, 6).translate(0, .5, 0), 1, 0, 0, 0, 0, 0, 0, .1]]), rope2 = rope.clone(), head = H.clone().add(g.position).setY(Q + 24.9), drum = vec(x, Q + 1.4, z + 4.5); L.root.add(rope, rope2);
    function lay(r, a, b) { r.position.copy(a); P0.subVectors(b, a); var l = P0.length(); r.scale.set(1, l, 1); r.quaternion.setFromUnitVectors(P1.set(0, 1, 0), P0.divideScalar(l)); } lay(rope2, drum, head);
    var lamps = [vec(x, Q + 27.4, z - 13.2), vec(x - 4, Q + 9.9, z - 5), vec(x + 4, Q + 9.9, z - 5)].map(function (q, j) { return F.halo({ pos: q, s: j ? .7 : 1.1, far: .012, max: 5, col: j ? [3.6, 2.2, .9] : [5, 1.2, .3], k: .9, flick: .1 }); });
    // the cage: bars all round, a door on the side toward the town, four chains to a ring
    var c = [], X = 1.3, Z = 1.0, HY = 2.15; c.push(box(2 * X, .07, 2 * Z, 9, 0, .035, 0), box(2 * X + .12, .12, .12, 10, 0, .06, Z), box(2 * X + .12, .12, .12, 10, 0, .06, -Z), box(.12, .12, 2 * Z, 10, X, .06, 0), box(.12, .12, 2 * Z, 10, -X, .06, 0), box(2 * X + .12, .12, .12, 10, 0, HY, Z), box(2 * X + .12, .12, .12, 10, 0, HY, -Z), box(.12, .12, 2 * Z, 10, X, HY, 0), box(.12, .12, 2 * Z, 10, -X, HY, 0), box(2 * X, .06, .06, 9, 0, 1.12, -Z), box(.06, .06, 2 * Z, 9, X, 1.12, 0), box(.06, .06, 2 * Z, 9, -X, 1.12, 0));
    [[X, Z], [X, -Z], [-X, Z], [-X, -Z]].forEach(function (q) { c.push(box(.13, HY, .13, 10, q[0], HY / 2, q[1]), bar(vec(q[0], HY, q[1]), vec(0, 3.1, 0), .035, .035, 9, 5)); }); c.push([new T.TorusGeometry(.17, .045, 6, 14), 3, 0, 3.2, 0, 0, .5, 0, .6]); for (i = -3; i <= 3; i++) c.push(bar(vec(i * .325, .1, -Z), vec(i * .325, HY, -Z), .024, .024, 9, 6)); [-1, 1].forEach(function (k) { for (i = -2; i <= 2; i++) c.push(bar(vec(X * k, .1, i * .33), vec(X * k, HY, i * .33), .024, .024, 9, 6)); });
    var d = [box(2 * X - .16, .07, .07, 10, 0, .14, 0), box(2 * X - .16, .07, .07, 10, 0, HY - .12, 0), box(2 * X - .16, .06, .06, 10, 0, 1.12, 0)]; for (i = -3; i <= 3; i++) d.push(bar(vec(i * .325, .1, 0), vec(i * .325, HY - .1, 0), .024, .024, 9, 6));
    var cg = new T.Group(), door = made(d), hinge = new T.Group(); hinge.position.set(-X, 0, Z); door.position.set(X, 0, 0); hinge.add(door); cg.add(made(c), hinge); L.root.add(cg);
    o = { x: x, z: z, g: cg, head: head, drum: drum, foot: vec(x, Q, z + 5.6), p: vec(x, Q + 16.3, z - 12.65), pp: vec(0, 0, 0), v: vec(0, 0, 0), q: new T.Quaternion(), pq: new T.Quaternion(), M: new T.Matrix4(), tx: 0, tz: 0, yaw: .35, mode: 'hang', t: 0, open: 0, light: F.hold({ pos: vec(0, 0, 0), k: 2.6, col: [1, .74, .42], r: 11 }), halo: F.halo({ pos: vec(0, 0, 0), s: .5, far: .01, max: 3, col: [3.4, 2.2, 1], k: 1, flick: .1 }) }; o.pp.copy(o.p); o.y0 = o.p.y;
    o.at = function (a, b, l, out) { return (out || vec(0, 0, 0)).set(a, b, l).applyMatrix4(o.M); };
    o.step = function (dt) {
      o.t += dt; o.pp.copy(o.p); o.pq.copy(o.q); var t = o.t;
      if (o.mode === 'hang') { var a = .075 * Math.sin(t * .92) + .03 * Math.sin(t * 2.1), b = .06 * Math.sin(t * .71 + 1); o.p.set(x + Math.sin(a) * 8.6, o.y0, z - 12.65 + Math.sin(b) * 8.6); o.tz = -a * .8; o.tx = b * .8; o.yaw += dt * .10 * Math.sin(t * .4); }
      else if (o.mode === 'strand') { o.v.y += ((o.y1 - o.p.y) * 90 - o.v.y * 7) * dt; o.p.y += o.v.y * dt; o.tx = M.damp(o.tx, .10 + .05 * Math.sin(t * 3.1), 3, dt); o.tz = M.damp(o.tz, -.12 + .06 * Math.sin(t * 2.3), 3, dt); }   // the last strand of the rope
      else if (o.mode === 'fall') { o.v.y -= 9.8 * dt; o.p.addScaledVector(o.v, dt); o.tx = M.damp(o.tx, .20, 1.1, dt); o.tz = M.damp(o.tz, -.16, 1.1, dt); }
      else if (o.mode === 'held') { o.v.y = M.damp(o.v.y, M.clamp((o.to.y - o.p.y) * 3, -9, 6), 6, dt); o.p.y += o.v.y * dt; o.p.x = M.damp(o.p.x, o.to.x, 1.6, dt); o.p.z = M.damp(o.p.z, o.to.z, 1.6, dt); o.tx = M.damp(o.tx, .03 * Math.sin(t * 5), 5, dt); o.tz = M.damp(o.tz, .03 * Math.sin(t * 4.1), 5, dt); }
      else { o.tx = M.damp(o.tx, 0, 12, dt); o.tz = M.damp(o.tz, 0, 12, dt); }
      o.q.setFromEuler(eu.set(o.tx, o.yaw, o.tz)); o.M.compose(o.p, o.q, ONE); o.at(.49, 2.02, -.84, o.light.pos); o.halo.pos.copy(o.light.pos); };
    o.draw = function (al, dt) { cg.position.lerpVectors(o.pp, o.p, al); cg.quaternion.slerpQuaternions(o.pq, o.q, al); hinge.rotation.y = M.damp(hinge.rotation.y, -o.open * 2.0, 4, dt); if (o.mode === 'hang' || o.mode === 'strand') { lay(rope, P2.set(0, 3.3, 0).applyQuaternion(cg.quaternion).add(cg.position).clone(), head); if (o.mode === 'strand') rope.scale.x = rope.scale.z = .4; rope.visible = rope2.visible = true; } else { rope2.visible = false; rope.visible = o.mode === 'fall'; if (rope.visible) { P2.set(0, 3.3, 0).applyQuaternion(cg.quaternion).add(cg.position); lay(rope, P2.clone(), P3.set(P2.x + Math.sin(o.t * 9) * 1.4, P2.y + 9, P2.z + Math.cos(o.t * 7) * 1.4).clone()); } } };
    // the strand gives a little more
    o.jerk = function (k) { o.y1 -= .3 * k; o.v.y -= 2.4 * k; F.sparks(head.x, head.y, head.z, 0, -1, 0, 7, { speed: 5 }); snd('woodCreak', { rate: M.rnd(1.3, 1.7), vol: .8 }); snd('ratchet', { rate: .7, vol: .7 }); };
    o.end = function () { lamps.forEach(F.drop); F.drop(o.light); F.drop(o.halo); }; return o;
  }
  // somebody standing in the cage, holding on
  function inside(m, o, x, z, yaw, hx, hz) { var h = m.a.handAt = { l: { p: vec(0, 0, 0), w: 1, pole: null, q: null }, r: { p: vec(0, 0, 0), w: 1, pole: null, q: null } }; m.step = function (dt) { m.t += dt; m.pp.copy(m.pos); o.at(x, .07, z, m.pos); m.brain(m, dt); m.path = null; m.yaw = m.want = o.yaw + yaw; m.speed = 0; m.vel.set(0, 0, 0); m.c.copy(m.pos).setY(m.pos.y + .95); m.aim.copy(m.pos).setY(m.pos.y + 1.3); o.at(hx[0], 1.30, hz[0], h.l.p); o.at(hx[1], 1.24, hz[1], h.r.p); }; m.a.noFootIK = true; m.step(1 / 60); m.pp.copy(m.pos); m.a._fresh = 3; }
  function outside(m, x, z, yaw) { delete m.step; m.a.handAt = null; m.a.noFootIK = false; m.pos.set(x, 3.2, z); m.pp.copy(m.pos); m.yaw = m.want = yaw; m.a._fresh = 3; }

  // Vane's launch, with the false light at her masthead. She runs along a line through the stacks and never quite lets you catch her
  function Launch(L) {
    var s = L.spots.falseLight, h = Hull(L, 'launch', s[0], s[2], s[3], 13, 1.4), pts = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (i) { return L.spots['chase' + i]; }).concat([L.spots.launchStop]).map(function (q) { return vec(q[0], 0, q[2]); }), line = new T.CatmullRomCurve3(pts, false, 'centripetal'); line.arcLengthDivisions = 500;
    h.len = line.getLength(); h.d = 0; h.spd = 0; h.run = false; h.hit = 0; h.t = 0; h.light = K.light(L, vec(s[0], 10, s[2])); h.light.end0 = h.light.end;
    var f = h.foe = { kind: 'launch', c: vec(0, 0, 0), aim: vec(0, 0, 0), pos: h.p, pp: h.pp, vel: vec(0, 0, 0), r: 3.4, half: .6, bound: 8, hp: 1800 * SR.diff().hp, lockMax: 3, alive: true, ghost: true, team: 'wreckers' }; f.hpMax = f.hp; G.foes.push(f);
    // her mast eats every shot. It slows her down, and all of it goes into the boiler, which will only take so much (h.broke)
    f.hurt = function (d, q) { h.hit = Math.min(2.4, h.hit + .25 + d * .012); if (h.run && !f.ghost) { f.hp = Math.max(0, f.hp - d); if (!f.hp) h.blow(); } if (h.zap > 0) return; h.zap = .09; var a = q.at || f.c; h.at(0, 9.3, 3.7, P4); F.bolt(P4, a, { w: .14, life: .16, k: 1.2, fork: 1 }); F.arcs(a.x, a.y, a.z, 1.6, 4); F.arcs(f.c.x, f.c.y + 1, f.c.z, 2.4, 4); at('zapWall', a, { vol: .8 }); };
    h.move = function (dt) {
      h.t += dt; h.hit = Math.max(0, h.hit - dt); h.zap = (h.zap || 0) - dt; var P = G.player;
      if (h.run) { var gap = P ? P.cpos.distanceTo(h.p) : 100, want = M.clamp(45 + (135 - gap) * .24, SR.settings.difficulty === 'easy' ? 30 : 38, 70) + (gap < 32 ? 22 : 0) - Math.min(16, h.hit * 11), left = h.len - h.d; if (h.wait > 0) { h.wait -= dt; if (gap > 165) want = Math.min(want, 27); } want = Math.min(want, Math.max(2, left * .55)); h.spd = M.damp(h.spd, want, want > h.spd ? .9 : 1.5, dt); h.d = Math.min(h.len, h.d + h.spd * dt); var u = h.d / h.len; line.getPointAt(u, P0); line.getTangentAt(u, P1); h.p.x = P0.x; h.p.z = P0.z; var y = Math.atan2(P1.x, P1.z), r = M.clamp(M.wrap(y - h.yaw), -.05, .05) / dt; h.yaw = M.dampAngle(h.yaw, y, 3.4, dt); h.heel = M.damp(h.heel, M.clamp(-r * .12, -.32, .32), 3, dt); if (left < 3) { h.run = false; h.stopped = true; } }
      else { h.spd = M.damp(h.spd, 0, 1, dt); h.heel = M.damp(h.heel, 0, 2, dt); }
      h.trim = -Math.min(.10, h.spd * .0022); h.step(dt); f.vel.set(Math.sin(h.yaw) * h.spd, 0, Math.cos(h.yaw) * h.spd); h.at(0, 1.5, 0, f.c); f.aim.copy(f.c);
      if (h.spd > 5) { h.at(0, .2, 4.6, P0); F.skim(h.sk = h.sk || {}, P0.x, P0.y, P0.z, f.vel.x, f.vel.z, M.sat(h.spd / 40) * .8, dt); }
    };
    // set down d metres along its way, at that speed
    h.setAt = function (d, spd) { h.d = d; h.spd = spd; line.getPointAt(d / h.len, P0); line.getTangentAt(d / h.len, P1); h.yaw = Math.atan2(P1.x, P1.z); h.put(P0.x, P0.z, h.yaw); };
    // too much, and up it goes: steam out of every seam, and no way on her
    h.blow = function () { h.run = false; h.broke = true; f.ghost = true; h.at(0, 1.6, -3.4, P0); F.boom(P0, 6, { noMark: true }); at('boomL', P0, { k: 5 }); at('boilOver', P0, { k: 5 }); for (var i = 0; i < 40; i++) F.steam(P0.x, P0.y, P0.z, P1.set(M.rnd(-7, 7), M.rnd(5, 17), M.rnd(-7, 7)), 1, M.rnd(1.6, 3.4)); Cam.quake(P0, 40); SR.hitstop(.1); };
    h.lamp = function (dt) { h.g.localToWorld(P0.set(0, 9.85, 3.7)); var l = h.light; l.p.copy(P0); l.w.p[0] = P0.x; l.w.p[1] = P0.y; l.w.p[2] = P0.z; if (h.spd > 6) l.a += dt * 1.5; l.draw(dt); };
    var e0 = h.end; h.end = function () { e0(); h.light.end(); f.alive = false; f.team = 'gone'; }; return h;
  }

  Lv[4] = function () {
    var P, boat = null, ferry = null, hold = null, hoot = null, men = [], boats = [], wisps = [], crew = [], strikes = K.strikes(), stat = SR.Menu.tally({ ko: 0, boats: 0, gap: 0 }), vane = null, mor = null, ket = null, lens = null, lantern = null, sheers = null, fleet = [], bw = null, night = 0, shell = [], wall = null, more = null;
    var L = Lv._coast({ begin: begin, step: step, draw: draw, end: end, level: { atmos: 'storm', storm: true, people: ['morwenna', 'vane', 'tamsin', 'denzil', 'jago', 'hand', 'lampman', 'stoker', 'foreman'], rigs: ['kittiwake', 'kettle', 'wisp', 'gunboat', 'props', 'breakwater'], makes: ['lit', 'rock', 'glass', 'marigold', function (add) { add(lump()); }] } });
    var S = function (n) { return L.spots[n]; }, sp = function (n, up) { var s = S(n); return vec(s[0], s[1] + (up || 0), s[2]); };

    function begin() {
      var cp = L.opts.cp || 0, k = S('kettle'); SR.Hud.show(true); SR.Guard.on = false; if (SR.Audio) { SR.Audio.through('mor', cp > 5 ? 'room' : 'radio'); }
      K.praise(L); L.on('ko', function (f) { if (f.kind === 'gunboat') { stat.boats++; if (stat.boats < 3) say('x_boat', { soft: 1 }); } else if (f.D && !f.friend) stat.ko++; }); K.downs(L, stat, function () { var a = function (b) { return b.alive; }; strikes.list.length = 0; if (boat && boat.run && !boat.stopped) return [boat.p.x - Math.sin(boat.yaw) * 140, 36, boat.p.z - Math.cos(boat.yaw) * 140, boat.yaw, 55]; return boats.some(a) ? [420, 30, 655, PI] : [408, 26, 676, .5]; }, function () { if (more) more(); });
      ket = SR.Build.statue('kettle', k[0], k[1], k[2], k[3], { whole: true, pose: false }); ket.suit.want.port = 0;
      sheers = Sheers(L, 420, 703.8); if (cp > 0) { sheers.mode = 'set'; sheers.p.set(403, 3.2, 707.4); sheers.yaw = .2; sheers.open = 1; cageBox(); }
      if (cp < 5) { boat = Launch(L); boat.light.on = 1; }
      wall = K.wall(L); wall.k = 0;   // (not yet: it stands there from the last scene on)
      P = G.player = SR.Bird(); all(true);
      if (cp === 0) P.place(150, 78, 20, .335); if (cp === 1) { P.place(410, 3.2, 708, .87); Cam.snap(.87, -.03); } if (cp === 2) { P.place(420, 3.2, 703, PI); Cam.snap(PI, 0); } if (cp === 3) { P.place(500, 34, 590, 2.1); Cam.snap(2.1, -.06); } if (cp === 4) { ferryAt(); ferry.put(S('ferrySafe')[0], S('ferrySafe')[2], S('ferrySafe')[3]); P.place(604, 16, 392, -.9); Cam.snap(-.75, -.05); }
      music(cp > 4 ? null : 'fight'); heat(0); SR.run(story(cp), 'story');
    }
    function end() { if (boat) boat.end(); if (ferry) ferry.end(); if (sheers) sheers.end(); fleet.forEach(function (b) { b.end(); }); SR.Hud.extra = null; if (hoot) hoot.stop(); if (lantern) F.drop(lantern); if (wall) wall.end(); SR.R.vol.uVolK.value = 1; SR.Mat.u.uGlowK.value = 1; }
    function cageBox() { W.addBox({ x: sheers.p.x, z: sheers.p.z, y0: 3.2, y1: 5.5, hx: 1.4, hz: 1.1, yaw: sheers.yaw, mat: 'metal', cover: 1 }); }
    function all(on) { ['beam', 'sprat', 'storm', 'dash', 'fly', 'melee', 'fire', 'jump'].forEach(function (k) { P.can[k] = !!on; }); }
    function goal(s, p, o) { SR.Hud.goal(s, o && o.n); if (p) SR.Hud.mark('goal', p, o); else SR.Hud.unmark('goal'); }
    function man(kind, s, o) { var y = s[1]; if (y == null || y < 4) y = W.ground(s[0], s[2], y == null ? 1e3 : 4.4, .5).y;
      // (three of the flat roofs are drawn a hand above the box you stand on)
      if (['roof0', 'roof2', 'roof3'].some(function (n) { var r = L.spots[n]; return r && r[0] === s[0] && r[2] === s[2]; })) (o = o || {}).lift = .14; var m = SR.Foes.man(kind, s[0], y, s[2], Object.assign({ yaw: s[3] || 0 }, o)); men.push(m); return m; }
    function near(p, d) { return Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < d; }
    // everybody in a list, down to so many left, with the count on the goal
    function until(list, left, text, of) { var last = -1; return function () { var l = list(), n = K.marks(l), all = of || l.length; if (n !== last) { last = n; if (text) SR.Hud.goal(text, { n: all - n, of: all }); } return n <= left; }; }   // of: how many there are in all (none: as many as are on the list)

    // ================================================================ 0  the fish cage
    // three of the harbour crew, sixty feet over the water, and six men who think that settles it
    function strung() {
      var RIDE = [['denzil', 'den', -.80, -.42, PI + .1, [-.65, -.975], [-.92, -.92]], ['tamsin', 'tam', .16, -.44, PI, [.325, 0], [-.92, -.92]], ['jago', 'jago', .81, -.36, PI - .2, [.975, .65], [-.92, -.92]]];   // (between the bars, not behind them)
      crew = RIDE.map(function (r) { var m = SR.Foes.friend(r[0], 420, 20, 691, { say: r[1] }); m.idle = 'look'; m.a.setIdle('look', 0); inside(m, sheers, r[2], r[3], r[4], r[5], r[6]); m.watch = function () { return P ? P.pos : null; }; return m; });
      return [['foreman', 421.2, 709.9, PI, 'wrench'], ['lampman', 416.4, 705.4, 2.9], ['lampman', 424.6, 705.2, -2.9], ['hand', 427.6, 709.0, -2.2], ['lampman', 412.8, 708.6, 2.4], ['hand', 417.6, 711.6, 2.8]].map(function (g) { var m = man(g[0], [g[1], 3.2, g[2], g[3]], { hush: true, weapon: g[4], lampLen: 9, hp: 18 }); m.ghost = true; m.lockMax = 1; m.watch = P.pos; return m; });
    }
    function* quay() {
      town(); var six = strung(), c = sheers, cage = function () { return P4.copy(c.p).setY(c.p.y + 1.2); };
      yield* scene(function* () {
        P.god = true; P.frozen = true; SR.fade(0, .5); drift(vec(441, 2.6, 668), vec(436, 8, 672), vec(420, 13, 694), vec(420, 19.5, 691), 6.5, 44); SR.Hud.card('Chapter 4', 'False Light', 5); yield 1.2; yield say('c4_01'); yield .2; shot(c.at(.34, 1.62, -5.0), function () { return c.at(.05, 1.42, 0, P1).clone(); }, 33, { ease: 0 }); yield say('c4_02'); yield .2;
        P.frozen = false; P.place(150, 78, 20, .335); Cam.snap(.335, -.08); P.auto = { x: 0, y: 1, sprint: 1 }; P.S.liftT = 0; shot(function () { return P0.set(P.cpos.x + 3.4, P.cpos.y - .5, P.cpos.z + 5.2); }, function () { return P1.set(P.cpos.x, P.cpos.y + .1, P.cpos.z); }, 46); yield 1.4;
      }, 'cage');
      P.place(255, 66, 318, .416); P.auto = null; P.god = false; P.frozen = false; Cam.snap(.416, -.08); goal('Get to the harbour crew', cage, { label: 'The harbour crew', near: 0 }); SR.Hud.tip('Hold {sprint} to fly', 6, function () { return P.mode === 'fly'; });
      yield function () { return P.cpos.distanceTo(c.p) < 104 || P.pos.z > 650; };
      // they have seen you. So have the men on the winch. (The light is made out here: a scene that is skipped would leave it burning)
      var key = F.hold({ pos: vec(415.9, 5.5, 709.9), k: 1.5, col: [1, .76, .48], r: 4.5, first: true });
      yield* scene(function* () {
        P.god = true; P.frozen = true; P.place(392, 22, 627, .416); Cam.snap(.416, 0); var f = six[0]; var w = six[5]; face(w, { to: P.cpos, side: .24, d: 1.9, fov: 32, h: -.12, up: -.02 }); yield .35; Tl.point(w, P.cpos, 2.4); yield say('c4_03', { by: w }); snd('jetKick', { vol: .5 }); shot(function () { return P0.set(P.cpos.x + 1.2, P.cpos.y - 1.7, P.cpos.z + 6.0); }, function () { return P1.set(P.cpos.x, P.cpos.y + .25, P.cpos.z); }, 40, { ease: 0 }); yield 1.15; key.pos.set(419.6, 5.5, 708.2); shot(vec(419.0, 5.2, 708.2), head(f, -.10), 30); yield .15; Tl.point(f, c.p, 2.2); yield say('c4_04'); f.a.move && f.a.move('chop', { speed: .55 }); shot(vec(422.9, 4.5, 707.2), function () { return P1.set(420.6, 4.5, 709.0); }, 40); say('c4_09'); yield 1.5;
        for (var i = 0; i < 3; i++) F.sparks(c.drum.x, c.drum.y - .1, c.drum.z, 0, 1, -.4, 9, { speed: 7 }); F.chips(c.drum.x, c.drum.y, c.drum.z, 0, 1, -.3, 10, [.4, .33, .22], { speed: 6 }); key.k = 0; snd('ratchet'); snd('bwChain', { rate: 1.4, vol: .8 }); Cam.shake(.25); yield .35; c.mode = 'fall'; c.v.set(0, -1, 0); SR.slow(.4, .7); shot(vec(427.6, 9.5, 683.2), function () { return P1.copy(c.p).setY(c.p.y + 1.4).clone(); }, 50); yield .45;
        c.y1 = 16.4; c.mode = 'strand'; c.jerk(1); snd('bwChain', { rate: .8 }); Cam.shake(.45); yield .6;
      });
      F.drop(key); yield* catching(c); yield* down(c, six);
    }
    // One strand is left. It holds until the player goes, or gives by itself; then time runs slower the less of it there is. Whoever misses is back
    // before it broke at once, and it holds a little longer
    function* catching(c) {
      var D = SR.settings.difficulty, x0 = c.p.x, z0 = c.p.z, T0 = 15, n = 0;
      for (; ;) {
        c.mode = 'strand'; c.y1 = 15.6; c.p.set(x0, 15.8, z0); c.v.set(0, 0, 0); c.yaw = .35; c.step(1 / 60); c.pp.copy(c.p); c.pq.copy(c.q); P.god = false; P.place(392, 21, 627, .416); P.frozen = false; P.charge = P.chargeMax; Cam.snap(Math.atan2(x0 - P.pos.x, z0 - P.pos.z), -.04);
        goal('Catch them!', function () { return P4.copy(c.p).setY(c.p.y); }, { label: 'The harbour crew', near: 0 }); SR.Hud.tip('Hold {sprint}: get under it', 15); music('kettle', .2); heat(1);
        var hold = (D === 'easy' ? 4 : D === 'hard' ? 1.6 : 2.6) + .6 * n, went = false, got = false, jerk = .3;
        yield function (dt) {
          var left = M.sat((c.p.y - .6) / T0), yours = dt / Math.max(.05, G.scale), dx = c.p.x - P.cpos.x, dz = c.p.z - P.cpos.z, dh = Math.hypot(dx, dz); if (SR.In.down('sprint') || P.vel.lengthSq() > 50) went = true;
          if (c.mode === 'strand') { SR.slow(.5, .2); hold -= yours; if ((jerk -= dt) <= 0) { jerk = M.rnd(.2, .4); c.jerk(.6); } if (went || hold <= 0) { c.mode = 'fall'; c.v.set(0, -1.5, 0); snd('bwChain', { rate: 1.6 }); snd('whooshS', { rate: .6 }); F.sparks(c.head.x, c.head.y, c.head.z, 0, -1, 0, 16, { speed: 8 }); Cam.shake(.3); } }
          else SR.slow((went ? M.lerp(.19, .36, left) : .1) * (D === 'easy' ? .8 : 1), .2);
          // the view leans toward them while they fly at it
          if (SR.In.down('sprint')) { var y = Math.atan2(dx, dz), pt = Math.atan2(c.p.y - .5 - dh * .10 - P.cpos.y, dh); if (Math.abs(M.wrap(y - Cam.yaw)) < .7) { Cam.yaw = M.dampAngle(Cam.yaw, y, 1.6, 5 * yours / 1.6); Cam.pitch = M.damp(Cam.pitch, pt, 1.6, 5 * yours / 1.6); } }
          got = P.cpos.distanceTo(P4.copy(c.p)) < 5.2 || dh < 4.2 && Math.abs(c.p.y - P.cpos.y) < 5; return got || c.p.y < .5;
        };
        SR.Hud.tip(null); goal(null); if (got) return;
        n++; F.splash(c.p.x, 0, c.p.z, 5); snd('splashL'); snd('boomS'); Cam.shake(.6); P.frozen = true; P.god = true; SR.Hud.lost(true); SR.Hud.card('', 'The cage went in', 2); yield .9; yield SR.fade(1, .5); SR.Hud.lost(false); SR.fade(0, .5);
      }
    }
    function under(c) { c.at(0, -1.14, 0, P.push.p); c.at(.52, -.04, .1, P.push.hl); c.at(-.52, -.04, .1, P.push.hr); P.push.yaw = c.yaw; }
    function* down(c, six) {
      c.mode = 'held'; c.p.y = Math.max(c.p.y, 4.2); c.v.y = Math.max(-3, c.v.y * .4); c.to = vec(c.p.x, 5.1, c.p.z); c.yaw = M.wrap(c.yaw); c.step(1 / 60); c.pp.copy(c.p); c.pq.copy(c.q); crew.forEach(function (m) { m.step(1 / 60); m.pp.copy(m.pos); m.a._fresh = 3; }); P.push = { up: true, p: vec(0, 0, 0), yaw: 0, k: 1.5, hl: vec(0, 0, 0), hr: vec(0, 0, 0) }; under(c); P.place(P.push.p.x, P.push.p.y - .95, P.push.p.z, c.yaw); all(false); P.god = true; SR.hitstop(.12); SR.slow(.3, .9); snd('heavyHit'); snd('clank'); snd('jetKick'); Cam.shake(.8); F.sparks(c.p.x, c.p.y, c.p.z, 0, -1, 0, 30, { speed: 12 }); c.blast = 1; heat(.3);
      // down on the quay, and out; and the other six have come round the winch
      function land() {
        if (c.mode === 'set') return; c.blast = 0; P.push = null; c.mode = 'set'; c.p.set(403, 3.2, 707.4); c.v.set(0, 0, 0); c.yaw = .2; c.step(1 / 60); c.pp.copy(c.p); cageBox(); P.frozen = true; P.place(405.9, 3.2, 706.4, -.53); P.pose = 'ease'; P.watch = crew[1]; Cam.snap(-.53, 0);
        outside(crew[0], 402.6, 709.8, 2.4); outside(crew[1], 403.8, 710.1, 2.6); outside(crew[2], 405.3, 710.0, 2.9); crew.forEach(function (m) { m.watch = function () { return P.pos; }; });
      }
      function round() {
        if (c.round) return; c.round = 1; c.open = 1; six.forEach(function (m, i) { var q = [[418.6, 706.3], [416.2, 704.6], [420.6, 703.4], [415.7, 711.0], [418.6, 713.0], [421.6, 706.9]][i]; arm(m); m.pos.set(q[0], 3.2, q[1]); m.pp.copy(m.pos); m.yaw = m.want = -HPI; m.a._fresh = 3; m.watch = P.cpos; m.brain = SR.Foes.IDLE; m.level = true; m.wait = .4 + i * .22; m.path = null; }); crew.forEach(function (m, i) { m.watch = null; m.pos.set(400.6 + i * .5, 3.2, 706.0 + i * 1.5); m.pp.copy(m.pos); m.idle = 'cower'; m.a.setIdle('cower', .1); m.a._fresh = 3; }); P.visor = 0; P.pose = P.watch = null; P.place(406.6, 3.2, 707.0, HPI); Cam.snap(HPI, -.015);
      }
      yield* scene(function* () {
        P.frozen = true; follow(vec(c.p.x - 6.6, 1.7, c.p.z - 5.6), vec(c.p.x - 4.9, 1.45, c.p.z - 5.6), function () { return P1.set(c.p.x, c.p.y - .5, c.p.z); }, 3.2, 54); SR.R.strike(P0.set(.5, .35, 1), 1.1); snd('thunder', { vol: .7 }); yield .7; face(P, { side: .55, d: 2.5, h: -.75, up: .12, fov: 38, ride: .9, push: .06 }); yield say('c4_18'); yield .25; c.to.set(406, 9, 700); shot(vec(396, 5.4, 696.4), function () { return P1.set(c.p.x, c.p.y + .2, c.p.z).clone(); }, 50); yield 1.1;
        land(); snd('stomp'); snd('clank', { rate: .7 }); Cam.shake(.35); F.puff(403, 3.3, 707.4, 12, { s0: .5, s1: 2.4, speed: 4, col: [.42, .39, .35], area: 1.6 }); shot(vec(408.6, 4.7, 712.6), function () { return P1.set(404.2, 4.5, 707.4); }, 46); P.visor = 1; yield .6; c.open = 1; snd('gateBang', { vol: .6, rate: 1.4 });
        yield .3; shot(vec(404.5, 4.95, 709.0), head(P, -.05), 34); yield say('c4_06'); shot(vec(405.35, 4.85, 707.5), head(crew[1], -.03), 32); yield say('c4_07'); P.visor = 0; snd('suitVisor');
        round(); snd('carbine'); snd('ricochet'); F.sparks(406.2, 4.7, 706.4, 1, .3, 0, 16, { speed: 9 }); follow(vec(412.2, 4.15, 717.4), vec(412.6, 4.1, 716.6), vec(412.9, 4.9, 706), 2.4, 58); SR.R.strike(P0.set(-1, .3, -.2), 1); yield 1.0;
      });
      land(); round(); c.step(1); yield* six_(six);
    }
    // everybody gets a rifle for this
    function arm(m) { if (m.wn === 'carbine') return; if (m.gun) m.gun.removeFromParent(); m.wn = 'carbine'; m.ranged = true; m.gun = SR.Props.make('carbine'); m.a.hold(m.gun); }
    // and nothing they have so much as marks the paint
    function pelt(six, dt) { six.forEach(function (m) { if (!m.alive || m.rag) return; m.aimP = Math.atan2(P.cpos.y - (m.pos.y + 1.4), Math.max(1, m.pos.distanceTo(P.pos))); m.wait -= dt; if (m.wait <= 0) { m.wait = M.rnd(.35, .9); SR.Foes.shoot(m, P, 1); } }); }
    // what a volley is for
    function* six_(six) {
      P.push = null; P.visor = 0; P.pose = null; if (P.pos.y > 4 || Math.abs(P.pos.x - 406.6) > 2) P.place(406.6, 3.2, 707.0, HPI); P.S.hardT = 0; Cam.snap(HPI, -.015); P.god = true; P.frozen = false; all(false); P.can.sprat = true; P.darts = true; P.spratT = 0; P.planted = true; P.camMode = 'six'; Cam.mode = 'lame'; heat(.5); six.forEach(function (m) { m.ghost = false; }); goal('Mark all six', null, { n: { n: 0, of: 6 } }); say('c4_05'); SR.Hud.tip('Hold {sprat} and look across all six. Then let go', 60);
      var sent = false, off = SR.on('volley', function (n) { if (n >= 6) { sent = true; return; } P.S.volley.length = 0; P.spratT = .15; SR.Hud.toast('All six at once'); }), last = -1; (L.off = L.off || []).push(off);
      yield function (dt) { pelt(six, dt); SR.slow(P.S.painting ? .22 : .42, .2); var n = P.S.painting ? P.locks.length : 0; if (n !== last) { last = n; SR.Hud.goal('Mark all six', { n: n, of: 6 }); if (n === 6) SR.Hud.tip('Let go', 60); } return sent; }; off(); SR.Hud.tip(null); goal(null); P.camMode = null; P.planted = false; P.can.sprat = false;
      yield* scene(function* () {
        P.frozen = true; drift(vec(425.8, 6.2, 713.4), vec(424.4, 5.4, 712.4), vec(410, 5.6, 706.8), vec(412, 4.4, 707.2), 2.2, 50); var t = 0; yield function (dt) { t += dt; SR.slow(t < .5 ? .5 : .26, .2); return t > 1.5 || six.every(function (m) { return !m.alive; }); };
        six.forEach(function (m) { if (m.alive) C.hit(m, 200, { kind: 'sprat', from: P.cpos.clone(), dir: P0.subVectors(m.c, P.cpos).normalize().clone(), at: m.c.clone(), force: 8 }); }); heat(0); SR.slow(.3, .5); yield .9; P.darts = false; crew.forEach(function (m) { m.idle = 'look'; m.a.setIdle('look', .5); m.watch = function () { return P.pos; }; }); shot(vec(409.3, 4.75, 709.6), head(P, -.06), 38); yield .3; yield say('c4_08'); yield .2;
      });
      six.forEach(function (m) { if (m.alive) m.out(null, true); }); P.darts = false; P.frozen = false; P.god = false; all(true); P.spratT = 0; crew.forEach(function (m, i) { m.watch = null; m.idle = null; m.a.setIdle(null, .3); m.go(356 + i * 1.6, 711 + i, 4.4, .6); }); SR.after(12, function () { crew.forEach(function (m) { m.dispose(); }); crew = []; }); SR.Menu.checkpoint(1);
    }

    // ================================================================ 1  the square
    // the ten in the square and on its roofs. They are there before the player has got to the quay: you can see them from the air
    var ten = null; function town() {
      var a = { x0: 412, x1: 460, z0: 716, z1: 752 }; ten = [['lampman', [421.5, 3.2, 731.5, 2.4]], ['hand', [446, 3.2, 733, -2.4]], ['stoker', [429, 3.2, 735, 3.0]], ['lampman', [437, 3.2, 736, -2.9]], ['hand', [417, 3.2, 727, 1.9]], ['lampman', [446, 3.2, 723, -1.9]], ['hand', [431.5, 3.2, 728, 3.1]], ['foreman', [436.5, 3.2, 719, 3.1]], ['lampman', 'roof1'], ['lampman', 'roof2']].map(function (q) { var s = S(q[1]) || q[1], roof = /roof/.test(q[1]); return man(q[0], s, { hush: true, hatch: q[0] === 'hand', area: roof ? { x0: s[0] - 1, x1: s[0] + 1, z0: s[2] - 1, z1: s[2] + 1 } : a }); });
    }
    function* square() {
      if (!ten) town(); var first = ten;   // (the nearest wake first, the others one after another)
      var c = sp('square', 1.5), wake = function () { first.slice().sort(function (a, b) { return a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos); }).forEach(function (m, i) { if (i < 4) m.o.hush = false; else SR.after(1.6 + (i - 4) * 1.5, function () { m.o.hush = false; }); }); }; goal('Clear the square', c, { n: { n: 0, of: 10 } }); music('fight'); heat(.6); var dived = false; L.on('landed', function (v, d) { if (d) dived = true; }); SR.Hud.tip('{melee} from the air: come down on top of them', 10, function () { return dived; }, 'once'); var hurt = false; first.forEach(function (m) { m.onHurt = function () { hurt = true; }; });
      yield function () { return hurt || near(c, 34); }; wake(); SR.Hud.unmark('goal'); if (first[7].alive) SR.emit('bark', first[7], 'fight'); yield until(reserve(first), 3, 'Clear the square');
      // and the rest of them, up from the quay and down off the hill, with lanterns over their heads
      var second = [['lampman', [358, null, 712, HPI]], ['hand', [362, null, 709, HPI], true], ['stoker', [366, null, 713, HPI]], ['lampman', [506, null, 713, -HPI]], ['hand', [503, null, 709, -HPI], true], ['hand', [508, null, 706, -HPI]], ['lampman', S('roof3')], ['lampman', S('roof0')]].map(function (q) { var s = q[1], roof = s[1] > 6; return man(q[0], s, { hatch: q[2], area: roof ? { x0: s[0] - 1, x1: s[0] + 1, z0: s[2] - 1, z1: s[2] + 1 } : null }); }); second.forEach(function (m) { m.fireT = M.rnd(3.5, 6.5); }); swarm(3, 50); SR.Hud.toast('The second wave'); snd('whistle', { vol: .6 }); heat(1);
      var every = first.concat(second, wisps); yield until(reserve(every), 0, 'Clear the square'); more = null; K.unmark(); SR.slow(.25, .7); goal(null); heat(0); yield 1.6; SR.Menu.checkpoint(2);   // (one count for both of them: nobody is counted anew)
    }
    // while Kit is down three more come running up from the quay (as many as are out of it, at most)
    function reserve(l) { more = function () { var n = Math.min(3, l.filter(function (m) { return !m.alive; }).length); for (var i = 0; i < n; i++) l.push(man(['hand', 'lampman', 'hand'][i], [404 + i * 3, null, 703, .6])); }; return function () { return l; }; }
    // wisps, down out of the cloud
    function swarm(n, r) { var a = Math.random() * 6; for (var i = 0; i < n; i++) { a += 6.28 / n; wisps.push(SR.Foes.wisp(P.pos.x + Math.sin(a) * r * 1.6, Math.max(24, P.pos.y) + M.rnd(75, 100), P.pos.z + Math.cos(a) * r * 1.6, {})); } }

    // ================================================================ 2  gunboats
    var RING = [[352, 520], [418, 470], [498, 508], [470, 566], [418, 548], [366, 566]];
    function* gunboats() {
      boats = [0, 1, 2].map(function (i) { var s = S('gb' + i), r = RING.slice(i * 2).concat(RING.slice(0, i * 2)); return SR.Foes.boat(s[0], s[2], { yaw: s[3], route: r, hush: true, speed: 10, volley: 3, hp: 480 }); }); more = function () { boats.forEach(function (b) { if (b.alive) b.hp += (b.hpMax - b.hp) * .5; }); swarm(2, 60); };
      yield* scene(function* () {
        P.god = true; drift(vec(441, 4.6, 566), vec(431, 4.2, 568), vec(414, 3.4, 524), vec(420, 3.4, 524), 5, 46); var k = 0; SR.run(function* () { while (k++ < 5) { var b = boats[k % 3]; b.pt('gun', P3.set(0, 1.48, 4.2), P1); F.glow(P1.x, P1.y, P1.z, 3.4, [7, 4, 1.4], .1); F.light(P1, 30, .12, [1, .75, .4], 26); at('boatGun', P1, { k: 4 }); yield .45; P2.set(M.rnd(380, 450), 0, M.rnd(672, 694)); F.splash(P2.x, 0, P2.z, 3.5); at('splashL', P2, { k: 3 }); Cam.shake(.16); yield .35; } }, 'shells'); yield say('c4_10');
      });
      P.god = false; boats.forEach(function (b) { b.o.hush = false; }); heat(.8); goal('Sink the gunboats', null, { n: { n: 0, of: 3 } }); SR.Hud.tip('Aim for the gun, or give them the Big Light: {beam}', 10, SR.In.tried('beam')); var all3 = function () { return boats; }, two = until(all3, 1, 'Sink the gunboats', 3), none = until(all3, 0, 'Sink the gunboats', 3); yield function (dt) { together(dt); return two(); }; wisps = wisps.concat(K.shoal(8, 130)); SR.Hud.tip('Hold {sprat}, sweep it across all of them, and let go', 8, SR.In.tried('sprat')); yield function (dt) { together(dt); return none(); }; more = null; goal(null); heat(.4); SR.after(.8, function () { say('c4_11'); }); yield* K.rest(wisps, 14); heat(0); yield 1.2; yield function () { return !SR.talking; }; SR.Menu.checkpoint(3);
    }

    // the horn, and then all of them at once. Whoever hangs still in the air gets the lot
    var horn = .4; function together(dt) { horn -= dt; if (horn > 0) return; horn = M.rnd(4.4, 5.8) / SR.diff().acc; var b = boats.filter(function (q) { return q.alive && q.parts.turret.alive; }); if (!b.length) return; at('ferryHorn', b[0].c, { k: 3, rate: 1.7, vol: .6 }); SR.after(.55, function () { b.forEach(function (q) { q.fireT = 0; }); }); }

    // ================================================================ 3  the Marigold
    var FW = vec(0, 0, 0), LF = vec(0, 0, 0), YK = 0;
    function ferryAt() { var s = S('ferryTeeth'); FW.set(Math.sin(s[3]), 0, Math.cos(s[3])); LF.set(FW.z, 0, -FW.x); YK = Math.atan2(-LF.x, -LF.z); ferry = Hull(L, 'marigold', s[0], s[2], s[3], 48, 4.6); ferry.gap = 64; ferry.drift = 0; ferry.lit = [-15, -9, -3, 3, 9].map(function (z) { return F.halo({ pos: vec(0, 0, 0), s: .9, far: .006, col: [3.2, 2.0, .8], k: .5, max: 3, z: z }); }); setGap(0); ferry.put(ferry.p.x, ferry.p.z); var e0 = ferry.end; ferry.end = function () { e0(); ferry.lit.forEach(function (h) { F.drop(h); }); }; }
    // gap: how far her side is from the rocks
    function setGap(slide) { var s = S('ferryTeeth'); ferry.p.x = s[0] - LF.x * ferry.gap + FW.x * slide; ferry.p.z = s[2] - LF.z * ferry.gap + FW.z * slide; }

    function* marigold() {
      ferryAt(); goal(null);
      yield* scene(function* () {
        P.god = true; ferry.drift = 1.2; hooter(); (function () { var t0 = G.time; shot(function () { return ferry.at(17 - (G.time - t0) * .8, 2.6, 41, P0).clone(); }, function () { return ferry.at(1, 6.5, 9, P1).clone(); }, 44); })(); yield .3; yield say('c4_12'); drift(vec(776, 5, 447), vec(774, 4.5, 446), vec(728, 7, 398), vec(733, 6, 404), 4, 50); yield say('c4_13');
      }, 'marigold');
      P.god = false; ferry.gap = Math.max(ferry.gap, 40); music('kettle', 1); goal('Reach the Marigold', function () { return ferry.at(5, 1.6, 0, P4); }, { label: 'The Marigold', near: 12 }); SR.Hud.tip('Get between her and the rocks', 12);
      yield function () { ferry.at(5, 1.6, 0, P0); return P.cpos.distanceTo(P0) < 24; }; goal(null); SR.Hud.tip(null);
      // both palms on her
      ferry.gap = 27; setGap(0); ferry.drift = 0; ferry.put(ferry.p.x, ferry.p.z); hold = ferry.hold = { g: 27, v: -1.1, u: 0, s: 0, t: 0, k: 0, al: 1, wave: 2.4, phase: 0, min: 99, lift: 0 }; all(false); P.S.storm = 0; P.stormT = 1e6; P.push = { p: vec(0, 0, 0), yaw: YK, k: 0, hl: vec(0, 0, 0), hr: vec(0, 0, 0) }; grip(); P.place(P.push.p.x, P.push.p.y - .95, P.push.p.z, YK); P.charge = P.chargeMax; Cam.snap(YK + .92, -.04); P.god = true;
      yield* scene(function* () { hold.auto = 0; shot(function () { return ferry.at(9.6, 1.0, 3.8, P0).clone(); }, function () { return P1.copy(P.cpos).addScaledVector(LF, -.3); }, 40); snd('clank', { vol: 1 }); snd('ferryGroan'); Cam.shake(.3); yield .5; hold.auto = .55; yield say('c4_14'); shot(function () { return ferry.at(17, 5.5, -13, P0).clone(); }, function () { return ferry.at(4, 2, 3, P1).clone(); }, 56); hold.auto = 1; yield 1.6; });
      hold.auto = null; Cam.snap(YK + .92, -.04); goal('Hold her off the Teeth'); SR.Hud.tip('Hold {sprint} to push. Stay on the mark: {move}', 12, function () { return SR.In.held('sprint') > 3; }, 'once'); SR.Hud.extra = gauge;
      yield function () { return !ferry.hold || hold.phase === 0 && (hold.g < 10.5 || hold.t > 26); }; if (!ferry.hold) return;
      // not enough. There is only one place to get more
      hold.phase = 1; hold.v = Math.min(hold.v, -.7); P.charge = Math.min(P.charge, .06); say('x_nocharge', { now: 1 }); snd('empty'); snd('ferryGroan', { rate: .8 }); P.can.storm = true; P.stormT = 0; var got = false, off = SR.on('stormCatch', function () { got = true; }); (L.off = L.off || []).push(off); goal('Call the lightning'); SR.Hud.tip('Hold {storm}: fist up. Let the storm push', 60, function () { return got; });
      yield function () { P.stormT = Math.min(P.stormT, 0); if (hold.g <= 0 && !hold.lost) { hold.lost = true; lost(); } return got; }; off(); hold.phase = 2; hold.v = Math.max(hold.v, -.3); heat(1); bolted(); goal('Everything we have'); SR.Hud.tip('Hold {sprint}!', 5, function () { return hold.g > 14; }); var said = false;
      yield function () { if (!said && hold.v > 1.5) { said = true; say('c4_15'); } return hold.g > 33; }; SR.Hud.extra = null; goal(null); stat.gap = hold.min; ferry.away = hold.v; ferry.hold = null;
      yield* scene(function* () { P.push = null; P.vel.set(0, 6, 0); shot(function () { return P0.copy(ferry.p).addScaledVector(LF, 34).addScaledVector(FW, 26).setY(4.5).clone(); }, function () { return P1.copy(ferry.p).setY(6).clone(); }, 50); snd('ferryHorn'); ferry.ahead = 4.5; yield 1.0; if (SR.talking) yield function () { return !SR.talking; }; yield 1.2; });
      music('fight', 2); heat(0); all(true); P.push = null; P.stormT = 0; P.god = false; SR.Menu.checkpoint(4);
    }
    function lost() { SR.Hud.extra = null; SR.stopScripts('story'); lights(.02); snd('ferryGroan', { rate: .6 }); snd('boomL'); Cam.shake(.8); P.frozen = true; SR.Menu.fail('The Marigold is on the Teeth', 1.8); }
    // where Kit is on her side, and where the hands go
    function grip() { var h = hold, u = h.u; ferry.at(5.78 - .10 * h.k, 1.42, u, P.push.p); ferry.at(4.9, 1.86, u + .30, P.push.hl); ferry.at(4.9, 1.86, u - .30, P.push.hr); }
    function holdStep(dt) {
      var h = hold, In = SR.In, on = h.auto != null ? h.auto : !P.frozen && (In.down('sprint') || In.down('fire') || h.phase === 2 && SR.touch) ? 1 : 0; h.t += dt; var mv = h.auto != null ? 0 : (Cam.fwd.x * In.move.y + Cam.right.x * In.move.x) * FW.x + (Cam.fwd.z * In.move.y + Cam.right.z * In.move.x) * FW.z; if (P.S.storm > 0) { mv = 0; on *= .4; }
      h.u = M.clamp(h.u + M.clamp(mv * 1.4, -1, 1) * 5.4 * dt, -13, 10); h.s = 5.6 * Math.sin(h.t * .43) + 2.4 * Math.sin(h.t * 1.13); h.al = 1 - M.sat((Math.abs(h.u - h.s) - 1.5) / 6.5); h.k = M.damp(h.k, on, 6, dt);
      P.charge = h.phase === 2 ? P.chargeMax * M.lerp(.4, 1, M.sat((33 - h.g) / 30)) : Math.max(0, P.charge - dt * .24 * h.k); var pw = h.k * (.3 + .7 * h.al) * (h.phase === 2 ? 1 : .25 + .75 * M.sat(P.charge * 1.5)), to = h.phase === 2 ? M.lerp(-.5, 5.4, pw) : h.phase === 1 ? M.lerp(-.95, -.55, pw) : M.lerp(-2.5, -.85, pw); h.v = M.damp(h.v, to, h.phase === 2 ? .85 : 1.2, dt);
      // a sea breaks over her from the weather side, and shoves
      h.wave -= dt; if (h.wave <= 0) { h.wave = M.rnd(2.6, 4.4); h.v -= h.phase === 2 ? .7 : .4; for (var i = 0; i < 7; i++) { ferry.at(-5.4, 2.5, M.rnd(-20, 18), P0); F.spray(P0.x, P0.y, P0.z, LF.x * 9, M.rnd(11, 17), LF.z * 9, 3.2, 2); } snd('splashL', { vol: .7, rate: M.rnd(.7, .9) }); Cam.shake(.26); ferry.heel = .07; }
      ferry.heel = M.damp(ferry.heel, h.phase === 2 ? .03 * h.k : 0, .9, dt); h.g += h.v * dt; if (SR.settings.difficulty === 'easy' && h.phase === 1) h.g = Math.max(h.g, 1.2); h.min = Math.min(h.min, h.g); ferry.gap = Math.max(-.6, h.g); ferry.yaw = S('ferryTeeth')[3] + (h.u - h.s) * .004 * h.k + Math.sin(h.t * .31) * .015; setGap(Math.sin(h.t * .2) * 1.2); ferry.step(dt); P.push.yaw = YK; P.push.k = h.k * (.45 + .55 * h.al); grip();
      // what it looks like: sparks at the palms, a boiling wake behind the boots, white water on the rocks, her plates complaining
      if (h.k > .3 && Math.random() < dt * 34) { var q = Math.random() < .5 ? P.push.hl : P.push.hr; F.sparks(q.x, q.y, q.z, LF.x, .4, LF.z, 2, { speed: 6 }); if (Math.random() < .3) F.arcs(q.x, q.y, q.z, .5, 1); }
      if (h.k > .2) { h.wash = (h.wash || 0) - dt; if (h.wash <= 0) { h.wash = .04; P0.copy(P.cpos).addScaledVector(LF, M.rnd(1.6, 3.4)); var y = sea(P0.x, P0.z); F.spray(P0.x + M.rnd(-.8, .8), y + .2, P0.z + M.rnd(-.8, .8), LF.x * 15 * h.k, M.rnd(3, 7), LF.z * 15 * h.k, h.phase === 2 ? 1.7 : 1.1, 1); if (Math.random() < .3) F.foam(P0.x, y, P0.z, 3.4); } }
      h.rock = (h.rock || 0) - dt; if (h.rock <= 0) { h.rock = .13; var s = S('ferryTeeth'), r = M.rnd(-20, 20); P0.set(s[0] + LF.x * M.rnd(7, 13) + FW.x * r, .4, s[2] + LF.z * M.rnd(7, 13) + FW.z * r); F.spray(P0.x, P0.y, P0.z, -LF.x * 4, M.rnd(5, 12), -LF.z * 4, 2.2, 1); }
      h.moan = (h.moan || 1.5) - dt; if (h.moan <= 0) { h.moan = M.rnd(3, 5); snd('ferryGroan', { vol: .75, rate: M.rnd(.8, 1.1) }); if (h.g < 7) Cam.shake(.2); }
      if (h.phase === 2 && Math.random() < dt * 9) arcOver();
    }
    // the bolt goes through Kit and into four hundred tonnes of ferry
    function arcOver() { var z = M.rnd(-20, 18); ferry.at(4.7, M.rnd(1, 2.6), z, P0); ferry.at(M.rnd(-2.6, 3.6), M.rnd(5, 9), z + M.rnd(-6, 6), P1); F.bolt(P0, P1, { w: .10, life: .13, k: 1.1, fork: 1 }); }
    // her cabin lights: they stutter, and come back, or do not
    function lights(end) { SR.run(function* () { var k = SR.Rooms.k, calm = SR.settings.flashes === false; for (var i = 0; i < 12; i++) { k.value = calm ? M.lerp(1, end, i / 11) : Math.random() < .4 ? .12 : M.rnd(.5, 1.5) * (end > .5 ? end : 1 - i / 12); yield .045 + Math.random() * .05; } k.value = end; }, 'lights'); }
    function bolted() { lights(1); SR.slow(.35, .7); for (var i = 0; i < 12; i++) arcOver(); ferry.lit.forEach(function (h) { h.k = 1.1; }); P0.copy(ferry.p).addScaledVector(LF, 9).setY(5); F.light(P0, 24, .35, [.65, .8, 1], 46); snd('lightningBig'); snd('ferryHorn', { rate: 1.05 }); snd('jetKick'); }
    function gauge(g, w, h, U) {
      var q = hold; if (!q || !ferry.hold) return; var n = Math.max(0, q.g), c = q.v > .2 ? '#ffc65c' : n < 11 ? '#ff5a3c' : '#f6eddc', x = h < 480 ? w * .58 : w / 2, y = h > w * 1.2 ? h * .355 : Math.max(92 * U, 84); g.globalAlpha = .62; g.fillStyle = '#0a0f16'; g.beginPath(); g.moveTo(x - 92 * U, y - 42 * U); g.lineTo(x + 92 * U, y - 42 * U); g.lineTo(x + 78 * U, y + 38 * U); g.lineTo(x - 78 * U, y + 38 * U); g.closePath(); g.fill(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = 8; g.globalAlpha = .92; g.fillStyle = '#a9dcec'; g.font = '600 ' + Math.max(16 * U, 11) + 'px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(SR.T('TO THE TEETH'), x, y - 26 * U); g.fillStyle = c; g.font = '800 ' + ((n < 11 && q.v < 0 ? 50 + 3 * Math.sin(q.t * 12) : 48) * U) + 'px "Barlow Condensed","Arial Narrow",sans-serif'; g.fillText(n.toFixed(n < 10 ? 1 : 0) + ' m', x, y + 8 * U); g.shadowBlur = 0;
      // the mark on her side: be there
      ferry.g.localToWorld(P4.set(4.95, 1.5, q.s)); SR.Hud.proj(P4, P3); if (P3.z < 0) return; var ok = q.al > .85, r = (ok ? 34 + 3 * Math.sin(q.t * 9) : 44) * U; g.strokeStyle = ok ? '#ffc65c' : '#a9dcec'; g.globalAlpha = ok ? .5 : .95; g.lineWidth = 3 * U; for (var i = 0; i < 4; i++) { g.beginPath(); g.arc(P3.x, P3.y, r, i * HPI + .35 + q.t * .4, i * HPI + 1.2 + q.t * .4); g.stroke(); }
      if (!ok) { SR.Hud.proj(P.cpos, P2); var dx = P3.x - P2.x, dy = P3.y - P2.y, d = Math.hypot(dx, dy); if (d > r + 50 * U) { g.beginPath(); g.moveTo(P2.x + dx / d * 40 * U, P2.y + dy / d * 40 * U); g.lineTo(P3.x - dx / d * r, P3.y - dy / d * r); g.setLineDash([8 * U, 8 * U]); g.stroke(); g.setLineDash([]); } }
    }
    function hooter() { snd('ferryHorn', { vol: .8 }); }

    // ================================================================ 4  the chase
    function* chase() {
      goal(null); boat.light.on = 1;
      yield* scene(function* () { P.god = true; boat.run = true; var b0 = boat.p.clone(); shot(function () { return P0.set(b0.x - 9, 3.2, b0.z - 26).clone(); }, function () { return P1.copy(boat.p).setY(boat.p.y + 4).clone(); }, 44); snd('whistle', { rate: 1.3, vol: .5 }); yield say('c4_16'); boat.run = false; P.vel.set(0, 0, 0); P.frozen = true; P.face = Math.atan2(boat.p.x - P.pos.x, boat.p.z - P.pos.z); P.watch = function () { return boat.p; }; yield .05; face(P, { to: vec(boat.p.x, P.cpos.y + .6, boat.p.z), side: .42, d: 1.9, fov: 32, ride: .6 }); yield .1; yield say('c4_17'); behind(); P.auto = { x: 0, y: 1, sprint: 1 }; snd('jetKick'); shot(function () { return P0.copy(P.cpos).addScaledVector(P2.set(Math.sin(boat.yaw), 0, Math.cos(boat.yaw)), 7.5).add(P2.set(P2.z, 0, -P2.x).multiplyScalar(2.6)).setY(P.cpos.y - .7); }, function () { return P1.copy(P.cpos); }, 46); yield 1.1; }, 'chase');
      // Whatever happened in the scene, and whoever skipped it: it begins in the air, at speed, with the launch in sight ahead. (It used to sail on while Kit was talking, and was gone before anybody could move)
      P.auto = null; if (!behind.on || P.cpos.distanceTo(boat.p) > 230) behind(); boat.run = true; boat.wait = 7;
      P.god = false; boat.foe.ghost = false; music('fly', .8); heat(1); var to = Math.atan2(boat.p.x - P.pos.x, boat.p.z - P.pos.z); Cam.snap(to, -.03); goal('Stay on the false light', function () { return P4.copy(boat.p).setY(boat.p.y + 6); }, { label: 'The false light', near: 0 }); SR.Hud.tip('Hold {sprint}. Every shot slows it down, and it can only take so many', 9, function () { return boat.foe.hp < boat.foe.hpMax * .8; }, 'once'); SR.Hud.boss(boat.foe, 'The false light'); var away = 0, t0 = 0; more = function () { var f = boat.foe; f.hp += (f.hpMax - f.hp) * .4; };
      var d = [260, 760, 1290, 1720], di = 0, call = 5, fall = [[1190, -560, -274], [1420, -700, -236], [1530, -780, -246], [1650, -880, -262]], fi = 0;
      yield function (dt) {
        var B = boat; call -= dt; t0 += dt; if (di < d.length && B.d > d[di]) { di++; B.at(0, 3, -3, P0); for (var i = 0; i < 3; i++) { var w = SR.Foes.wisp(P0.x + M.rnd(-5, 5), 6 + i * 3, P0.z + M.rnd(-5, 5), {}); w.vel.set(M.rnd(-9, 9), 17, M.rnd(-9, 9)); wisps.push(w); } snd('vaneLaunch', { vol: .8 }); }
        if (call <= 0 && B.run) { call = M.rnd(2.6, 4.2) / SR.diff().acc; snd('stormCall', { vol: .4, rate: 1.5 }); var t = 1.25; strikes.call(P.cpos.x + P.v.x * t, P.cpos.z + P.v.z * t, { t: t }); strikes.call(P.cpos.x + P.v.x * (t + .5) + M.rnd(-22, 22), P.cpos.z + P.v.z * (t + .5) + M.rnd(-22, 22), { t: t, after: .3 }); B.at(0, 9.6, 3.7, P0); F.bolt(P0, P1.set(P0.x + M.rnd(-20, 20), 240, P0.z + M.rnd(-20, 20)), { w: .5, life: .26, fork: 3, k: 1.3 }); }
        if (fi < fall.length && B.d > fall[fi][0]) { rockfall(fall[fi][1], fall[fi][2]); fi++; } K.marks(wisps, 130);
        // more than 400 m ahead, and she is gone
        var gap = P.cpos.distanceTo(B.p), g = SR.Hud.marks.goal; if (g) { g.label = gap > 230 ? 'Getting away' : null; g.col = gap > 230 ? '#ff5a3c' : null; } away = gap > 400 && B.run && !P.dead && t0 > 6 ? away + dt : 0; if (away > 1.6) { gone(); return false; } return B.stopped || B.broke;
      };
      more = null; SR.Hud.boss(null); K.unmark(); heat(0);
      if (boat.broke) {
        wisps.forEach(function (w) { if (w.alive) { w.o.hush = true; w.o.home = vec(-1300, 90, -900); } }); goal(null); SR.slow(.35, .9);
        yield* scene(function* () { P.god = true; var a = boat.yaw + 2.2, b = boat.p; shot(function () { return P0.set(b.x + Math.sin(a) * 27, 4.4, b.z + Math.cos(a) * 27).clone(); }, function () { return P1.copy(b).setY(b.y + 4.5).clone(); }, 44); yield 2.1; SR.fade(1, .6); yield .7; });
        boat.put(S('launchStop')[0], S('launchStop')[2], S('launchStop')[3]); yield* meet(); SR.Menu.checkpoint(5); return;
      }
      goal('See who is holding it', function () { return P4.copy(boat.p).setY(boat.p.y + 3); }, { label: 'The false light', near: 0 }); wisps.forEach(function (w) { if (w.alive) { w.o.hush = true; w.o.home = vec(-1300, 90, -900); } }); yield function () { return P.cpos.distanceTo(boat.p) < 55; }; goal(null);
      yield* meet(); SR.Menu.checkpoint(5);
    }
    function behind() { behind.on = true; boat.run = false; boat.setAt(120, 40); var a = boat.yaw, s = Math.sin(a), c = Math.cos(a); P.frozen = false; P.face = null; P.watch = null; K.pose(P, boat.p.x - s * 150, 27, boat.p.z - c * 150, a); P.vel.set(s * 46, 0, c * 46); Cam.snap(a, -.05); }
    function gone() { SR.stopScripts('story'); more = null; SR.Hud.boss(null); K.unmark(); goal(null); P.frozen = true; P.god = true; boat.light.on = 0; SR.Menu.fail('The false light got away', 1.8); }
    // the bolt takes the edge off the cliff, and the cliff comes down across the way
    function rockfall(x, z) { var g = W.floor(x, 200, z, {}); var y = Math.max(30, g.water ? 34 : g.y), i; P0.set(x, y, z); F.bolt(P1.set(x + M.rnd(-40, 40), 280, z + M.rnd(-40, 40)), P0, { w: 1.1, life: .34, fork: 4, k: 1.6, col: [1.6, 2.6, 5], flick: .05 }); F.boom(P0, 9, { noMark: true }); SR.R.strike(P2.subVectors(P0, Cam.pos).setY(Math.abs(P2.y) + 5), 1); at('lightningBig', P0, { k: 5 }); at('boomL', P0, { k: 5 }); Cam.quake(P0, 90);
      for (i = 0; i < 9; i++) { var r = M.rnd(.8, 2.6), b = SR.boulder(); b.scale.setScalar(r); b.position.set(x + M.rnd(-9, 9), y + M.rnd(-3, 3), z + M.rnd(-9, 9)); L.root.add(b); SR.Foes.toss(b, vec(M.rnd(-7, 7), M.rnd(2, 12), M.rnd(-7, 7)), 9, { r: r, ws: M.rnd(1, 3), each: function (d) { if (!d.hit && P && !P.dead && d.m.position.distanceTo(P.cpos) < d.r + 1.1) { d.hit = true; P.hurt(18, { kind: 'debris', from: d.m.position.clone(), dir: P3.subVectors(P.cpos, d.m.position).normalize().clone(), at: P.cpos.clone(), force: 9 }); } } }); } }

    // ---------------------------------------------------------------- whose light it is
    function* meet() {
      var bx = boat.p.x, bz = boat.p.z, y0 = 1.95; boat.yaw = y0; boat.light.wide = .12; boat.light.a = y0; P.locks.length = 0; C.clear(); strikes.list.length = 0; vane = SR.Foes.friend('vane', bx, 1, bz, { yaw: 0, say: 'vane' }); aboard(vane, boat, .42, .95, 4.88, 0); vane.watch = P; var lift = 0, hand = { p: vec(0, 0, 0), w: 1, pole: null, q: null }, key = F.hold({ pos: vec(0, 0, 0), k: 2.9, col: [.80, .88, 1], r: 8 }); vane.a.handAt = { r: hand }; vane.show = function () { boat.g.localToWorld(hand.p.set(.05, 1.96 + .17 * lift, 5.02)); boat.g.localToWorld(key.pos.set(1.7, 2.7, 7.4)); }; vane.a.soak(.6); music('home', 2);
      var f = vec(Math.sin(y0), 0, Math.cos(y0)), l = vec(f.z, 0, -f.x), kx = bx + f.x * 13.5, kz = bz + f.z * 13.5, by = function (a, b, y) { return vec(bx + f.x * a + l.x * b, y, bz + f.z * a + l.z * b); };
      // a view from beside her: it goes up and down with the launch, less a fifth, and never leans
      var rd = function (p0, p1, sec) { var t0 = G.time; return function () { return P0.lerpVectors(p0, p1 || p0, M.smooth((G.time - t0) / (sec || 5))).setY(P0.y + (vane.a.root.position.y - .94) * .82); }; }, crackle = function (dt) { if (Math.random() < dt * 34) { boat.at(0, 9.7, 3.7, P0); boat.at(M.rnd(-1.7, 1.7), M.rnd(4.5, 9), M.rnd(2.4, 5.4), P1); F.bolt(P0, P1, { w: .06, life: .1, k: .9 }); if (Math.random() < .5) F.light(P0, 20, .08, [.7, .78, 1], 26); } boat.light.k = .3 + .7 * Math.random(); };
      yield* scene(function* () {
        P.god = true; P.frozen = true; P.place(kx, 1.5, kz, y0 + PI); P.watch = vane; Cam.snap(y0 + PI, 0); SR.fade(1, .01); yield .05; SR.fade(0, .4); drift(by(18.6, -2.9, 4.2), by(17.3, -2.3, 3.9), by(6, .3, 3.1), by(6, .3, 3.3), 5, 40); yield 1.5;
        // a flash, and there is a face under the false light
        SR.R.strike(P0.copy(l).setY(.35), 1.1); snd('thunder', { vol: .7 }); face(vane, { to: P, side: -.42, d: 3.0, fov: 31, h: -.12, up: -.20, ride: .82 }); yield .35; yield say('c4_20'); yield .25;
        face(P, { to: vane, side: .38, d: 1.75, fov: 31, ride: .6 }); yield .2; P.visor = 1; snd('suitVisor'); yield .5; yield say('c4_21'); yield .3;
        shot(rd(by(8.5, 2.5, 2.0), by(7.7, 1.9, 2.15), 5), head(vane, -.15), 33); say('c4_23'); yield 4.0; face(P, { to: vane, side: .44, d: 1.7, fov: 30, ride: .6 }); P.actor.face.mood = 'worry'; P.actor.face.k = .8; yield 1.35; face(vane, { to: P, side: -.32, d: 1.5, fov: 28, ride: .86 }); if (SR.talking) yield function () { return !SR.talking; }; yield .35;
        P.actor.face.mood = null; face(P, { to: vane, side: .30, d: 1.5, fov: 29, ride: .6, push: .13 }); yield .35; yield say('c4_24'); yield .3; face(vane, { to: P, side: -.26, d: 1.35, fov: 26, ride: .9, push: .12 }); yield .1; yield say('c4_25'); yield .4;
        // and she gives the storm somewhere to go
        var t = 0, top = vec(0, 0, 0); shot(function () { return boat.at(-.66, 2.30, 6.05, P0); }, function () { return boat.at(.12, 1.98, 4.96, P1); }, 36); yield .2; yield tween(.26, function (k) { lift = k; }); yield tween(.11, function (k) { lift = 1 - k; }, function (x) { return x * x; }); snd('clank', { rate: 1.6 }); snd('mastHum'); snd('stormCall', { rate: 1.3 }); yield .3;
        P.watch = function () { return boat.at(0, 9.7, 3.7, top); }; shot(function () { return boat.at(2.1, 2.5, 8.4, P0); }, function () { return boat.at(0, 7.6, 3.8, P1); }, 48); yield function (dt) { t += dt; crackle(dt); return t > .75; }; t = 0; face(P, { to: vane, side: .5, d: 1.9, h: -.28, up: .0, fov: 33, ride: .6 }); P.actor.face.mood = 'awe'; yield function (dt) { t += dt; crackle(dt); return t > .65; };
        // past her shoulder: all of it, into one lamp
        shot(rd(by(2.35, 1.50, 2.52)), function () { return P1.copy(P.cpos).setY(P.cpos.y + .45).addScaledVector(l, -.7); }, 32); yield .25;
        boat.at(0, 9.7, 3.7, P0); F.bolt(P0, P.suit.lens, { w: .30, life: .62, fork: 3, k: 1.25, col: [1.5, 1.7, 4.4], jag: .12, thin: .5, near: 5 }); for (var i = 0; i < 3; i++) F.bolt(P0, P1.copy(P.cpos).add(P2.set(M.rnd(-.5, .5), M.rnd(-.6, .6), M.rnd(-.3, .3))), { w: .10, life: .5, fork: 2, k: 1, col: [1.5, 1.7, 4.4], jag: .17, thin: .5, near: 5 }); F.light(P.cpos, 34, .5, [.72, .76, 1], 24); if (SR.settings.flashes) SR.R.flash.set(.09, .08, .13); SR.R.strike(P2.copy(f).setY(.5), .9); snd('lightningBig'); snd('boom'); P.pose = 'jolt'; P.actor.face.mood = 'pain'; SR.hitstop(.12); Cam.shake(.9); P.charge = 0; P.hp = 60; boat.light.on = 0; SR.slow(.35, .8); t = 0; yield function (dt) { t += dt; if (Math.random() < dt * 60) F.arcs(P.cpos.x + M.rnd(-.4, .4), P.cpos.y + M.rnd(-.8, .8), P.cpos.z + M.rnd(-.4, .4), .6, 3); return t > .42; };
        // the lamp, going out
        shot(function () { var c = P.suit.lens, d = P.suit.chestF; return P0.set(c.x + d.x * 1.35 + d.z * .40, c.y + .16, c.z + d.z * 1.35 - d.x * .40); }, function () { return P1.copy(P.suit.lens).setY(P.suit.lens.y + .17); }, 40); t = 0; P.pose = null; P.watch = function () { return P2.copy(P.suit.lens).addScaledVector(P.suit.chestF, .35); }; P.actor.face.k = .5; yield function (dt) { var a = t; t += dt; if (a < .2 && t >= .2) snd('suitPower', { rate: .55 }); P.dark = t < .2 ? 0 : t < .3 ? .95 : t < .44 ? .1 : t < .56 ? .97 : t < .74 ? .45 : 1; if (Math.random() < dt * 9) F.arcs(P.suit.lens.x, P.suit.lens.y - .1, P.suit.lens.z, .3, 2); return t > .95; }; P.dark = 1; P.watch = null; P.actor.face.mood = 'asleep'; P.actor.face.k = 1; yield .35; P.pose = 'fall';
        // and nothing to hold them up
        SR.R.strike(P0.copy(l).setY(.5), .8); P.frozen = false; P.adrift = 1; P.back = 1.45; P.knock(P0.copy(f).multiplyScalar(6.5).setY(8.5).clone(), 3); SR.slow(.55, 2.2); t = 0; shot(function () { return P0.set(P.cpos.x - f.x * 1.3, 10.6, P.cpos.z - f.z * 1.3); }, function () { return P1.copy(P.cpos); }, 40); yield function (dt) { t += dt; return P.pos.y < sea(P.pos.x, P.pos.z) - .2 || t > 4; };
        var sx = P.pos.x, sz = P.pos.z, sy = sea(sx, sz); shot(vec(sx - f.x * 1.3, 10.6, sz - f.z * 1.3), vec(sx, sy, sz), 40); P.frozen = true; P.adrift = 0; P.actor.root.visible = false; P.vel.set(0, 0, 0); P.place(sx, 40, sz, y0); F.splash(sx, sy, sz, 1.5); snd('splashL'); for (i = 0; i < 4; i++) F.ring(sx, sy + .15, sz, .5, 4 + i * 2.6, 1.6 + i * .3, [.55, .64, .70], { tile: F.TILE.RIPPLE, look: 1, a: .5, delay: i * .14 }); yield 1.3; SR.fade(1, .7); yield .8;
      }, 'reveal'); P.pose = P.watch = null; P.adrift = P.back = 0; P.actor.root.visible = true; P.S.stun = 0;
      F.drop(key); if (vane) { vane.dispose(); vane = null; } boat.g.visible = false; boat.light.on = 0; boat.light.k = 0; boat.foe.ghost = true; P.visor = 0;
    }
    // ================================================================ 5  the Penny Light
    // the island with nothing to run on: dark windows, a dark lamp, and what the baked light made of them
    function power(on) { var k = +on; L.penny = on === true ? true : k ? .5 * k : false; night = k ? 0 : 1; SR.Mat.u.uGlowK.value = M.lerp(.03, 1, k); SR.R.vol.uVolK.value = M.lerp(.16, 1, k); var a = S('lantern'); L.halos.forEach(function (h) { if (h.k0 == null) h.k0 = h.k; if (Math.hypot(h.pos.x - a[0], h.pos.z - a[2]) < 160) h.k = h.k0 * k; }); L.lv.data.lamps.forEach(function (l) { if (l.name === 'penny') SR.Water.lamps.forEach(function (w) { if (Math.abs(w.p[0] - l.p[0]) < 1 && Math.abs(w.p[2] - l.p[2]) < 1) { if (w.k0 == null) w.k0 = w.k; w.k = w.k0 * k; } }); }); }
    function whole(on) { if (L.dyn.lantern) L.dyn.lantern.visible = on; if (L.dyn.lanternB) L.dyn.lanternB.visible = !on; }
    // eleven boats, running for a light that has gone out
    function setSail() {
      if (fleet.length) return; for (var i = 0; i < 11; i++) { var u = i / 10, b = Hull(L, ['smack0', 'smack1', 'smack2', 'smack3', 'smack1'][i % 5], M.lerp(-196, 6, u) + M.rnd(-9, 9), -500 - 46 * Math.sin(u * 3.1) - (i % 3) * 26, 0, 9, 1.5); b.i = i; b.spd = 5.2 + (i % 4) * .3; b.want = Math.atan2(M.lerp(-150, -80, u) - b.p.x, -214 - b.p.z); b.yaw = b.want; b.halo = F.halo({ pos: vec(0, 0, 0), s: .55, far: .013, max: 6, col: [3.8, 2.5, 1.1], k: .9, flick: .15 }); b.turnAt = 1e9; b.put(b.p.x, b.p.z, b.want); (function (q) { var e = q.end; q.end = function () { e(); F.drop(q.halo); }; })(b); fleet.push(b); } }
    function sail(dt) { fleet.forEach(function (b) { if (G.time > b.turnAt) b.want = Math.atan2(190 + b.i * 14 - b.p.x, 40 - b.p.z); var d = M.wrap(b.want - b.yaw), r = M.clamp(d * .5, -.22, .22); b.yaw += r * dt; b.heel = M.damp(b.heel, -r * 1.1, 1.2, dt); b.p.x += Math.sin(b.yaw) * b.spd * dt; b.p.z += Math.cos(b.yaw) * b.spd * dt; b.step(dt); }); }
    function* limp() {
      all(false); P.can.fly = P.can.jump = true; P.dark = 0; P.weak = 1; P.charge = 0; P.sky = .0001; P.hp = 58; P.god = true; P.frozen = false; P.S.stun = 0; P.place(-590, 15, -176, .90); Cam.snap(.90, -.02); L.storm = false; SR.fade(1, .01); SR.fade(0, 1.2); music(null, 2); goal('Get home', vec(-300, 6, 58), { label: 'The Penny Light', near: 12 }); P.S.cutT = .8; yield .6; say('x_low2', { soft: 1 }); say('c4_26');
      var t = 0; yield function (dt) { t += dt; P.hp = Math.min(P.hp, 60); return t > 6.6 && !SR.talking || Math.hypot(P.pos.x + 300, P.pos.z - 58) < 95; };
      // and the light goes out
      var a = S('lantern'); setSail(); for (var i = 0; i < 3; i++) F.bolt(P0.set(a[0] + M.rnd(-50, 50), 320, a[2] + M.rnd(-50, 50)), P1.set(a[0], 65.6, a[2]), { w: 1.7 - i * .4, life: .6, fork: 6, k: 1.7, col: [1.7, 2.6, 5], flick: .04 }); F.boom(P1, 5, { noMark: true }); F.light(P1, 220, .8, [.7, .8, 1], 120); SR.R.strike(P2.subVectors(P1, Cam.pos).normalize(), 1.2); if (SR.settings.flashes) SR.R.flash.set(.12, .14, .2); snd('lightningBig'); snd('lampsOut'); Cam.shake(.5); power(false); yield .7; say('c4_27'); say('c4_28'); say('c4_29');
      goal('Get to the Penny Light', sp('gallery', 1), { label: 'The lamp gallery', near: 5 }); SR.Hud.tip('Hold {jump} to climb', 8, SR.In.tried('jump')); music('home', 3); yield function () { P.hp = Math.min(P.hp, 60); return P.cpos.distanceTo(sp('gallery', 1)) < 8.5; }; goal(null); SR.Hud.tip(null);
      yield* relight(); yield* claw(); SR.Menu.checkpoint(6);
    }
    var C0 = vec(-332, 59.58, 130), hold1 = null;
    function part(on) { P.lens(on); }
    // the lens, out of the rig and in somebody's hand
    function makeLens() { var g = SR.Build.piece('kittiwake', ['core']); L.root.add(g); g.glow = g.mat.userData.u.uGlow.value[0]; g.glow.set(1, .72, .34, 3.2); g.halo = F.halo({ pos: vec(0, 0, 0), s: .6, col: [3.0, 2.0, .9], k: .26, far: .004, max: 1.4 }); g.lit = F.hold({ pos: g.halo.pos, k: .85, col: [1, .78, .45], r: 7 }); shell.push(g); return g; }
    function dropLens() { if (!lens) return; F.drop(lens.halo); F.drop(lens.lit); lens.dispose(); lens = null; }

    // round the gallery with it, in both hands: the only light on the coast
    // the middle of the lamp room; on its landward side, between two uprights, where the keeper's handle is (UX, UZ: the way out from the middle there)
    var CX = -332, CZ = 130, UX = Math.sin(.262), UZ = Math.cos(.262), HX = CX + UX * 2.44, HZ = CZ + UZ * 2.44;
    function rail() { var x = P.pos.x - CX, z = P.pos.z - CZ, d = Math.hypot(x, z); if (d > 3.95) { P.pos.x = CX + x / d * 3.95; P.pos.z = CZ + z / d * 3.95; } }     // the gallery's rail holds whoever limps along it
    function out(r, y, side) { return vec(CX + UX * r + UZ * (side || 0), y, CZ + UZ * r - UX * (side || 0)); }     // side: to the right of whoever stands there and looks in
    function* carry() {
      var h = { l: { p: vec(0, 0, 0), w: 0, fd: vec(0, 0, 0), pm: vec(0, 0, 0) }, r: { p: vec(0, 0, 0), w: 0, fd: vec(0, 0, 0), pm: vec(0, 0, 0) } }, got = { done: false }, gust = 1.2, blow = 0, lx = P.suit.lens.clone(), c = vec(0, 0, 0); lens.at = c;
      P.led = function () { var f = P.suit.chestF, sx = f.z, sz = -f.x, n; lx.copy(P.suit.lens); c.set(lx.x + f.x * .40, lx.y - .07, lx.z + f.z * .40); for (n in h) { var s = n === 'l' ? 1 : -1; h[n].p.set(c.x + sx * .125 * s - f.x * .03, c.y - .03, c.z + sz * .125 * s - f.z * .03); h[n].fd.set(f.x * .8 - sx * .25 * s, .25, f.z * .8 - sz * .25 * s); h[n].pm.set(-sx * s, .1, -sz * s); } };
      P.watch = null; P.actor.face.mood = null; P.frozen = false; P.face = null; P.pose = null; P.reach = h; h.l.w = h.r.w = 1; P.dark = 1; P.lame = 1.35; P.place(-330.9, 57.18, 126.62, 1.75); Cam.snap(1.75, -.06); goal('Carry it to the lamp', out(2.55, 58.75), { label: 'The lamp', near: 1.5 }); lens.lit.r = 11;
      SR.Use.add({ pos: vec(HX, 58.2, HZ), r: 1.55, h: 2, label: 'Set it in the lamp', act: function () { got.done = true; } });
      // the wind has its own idea where the two of them should go
      yield function (dt) { gust -= dt; if (gust <= 0) { gust = M.rnd(2.2, 3.4); blow = 1; snd('whoosh', { vol: .55, rate: .55 }); Cam.shake(.22); P.actor.flinch(.5, .8, .5); lens.halo.flick = .5; } blow = Math.max(0, blow - dt / 1.1); P.lame = 1.45 - .85 * M.smooth(blow); lens.halo.k = .30 - .12 * blow * Math.random(); lens.lit.k = 5 - 2.4 * blow * Math.random(); rail(); return got.done; };
      goal(null); SR.Hud.tip(null);
      // the lamp sees who brings it
      yield* scene(function* () {
        var a = out(2.80, 58.52), b = out(1.18, 59.52), k = 0; P.frozen = true; P.lame = 0; P.place(CX + UX * 3.22, 57.18, CZ + UZ * 3.22, PI + .262); P.watch = out(1.5, 59.3); lens.halo.k = .22; lens.lit.k = 1.1; P.led = null; lens.at = a.clone(); follow(out(1.36, 59.40, .02), out(1.30, 59.46, .02), function () { return P0.copy(out(3.1, 58.78)); }, 3, 44);
        P.led = function () { lens.at = P1.copy(a).lerp(b, k).clone(); lens.at.y += .10 * Math.sin(PI * k); for (var n in h) { var s = n === 'l' ? -1 : 1, q = Math.min(k, .30); h[n].p.copy(out(M.lerp(2.83, 1.21, q), M.lerp(58.49, 59.49, q), .125 * s)); h[n].fd.set(-UX * .9 - UZ * .2 * s, .25, -UZ * .9 + UX * .2 * s); h[n].pm.set(-UZ * s, .1, UX * s); } }; yield .5; yield tween(1.25, function (x) { k = x; lens.lit.k = 1.1 + 9 * x * x; }); snd('lensRing'); if (SR.settings.flashes) SR.R.flash.set(.16, .11, .05); lens.lit.k = 14; yield .5;
      });
      P.led = null; P.reach = null; P.watch = null;
    }
    function cradle() { var p = [[new T.TorusGeometry(.30, .022, 10, 40), 4, 0, 0, 0, 0, 0, 0, .7], [new T.TorusGeometry(.62, .030, 10, 48), 4, 0, 0, .03, 0, 0, 0, .7], [new T.TorusGeometry(.62, .012, 8, 48), 10, 0, 0, -.004, 0, 0, 0, .7]], i; for (i = 0; i < 6; i++) { var a = i * PI / 3 + .52, s = Math.sin(a), c = Math.cos(a); p.push(bar(vec(s * .30, c * .30, 0), vec(s * .62, c * .62, .03), .014, .018, 4, 8), [new T.SphereGeometry(.030, 10, 8), 4, s * .62, c * .62, 0, 0, 0, 0, .8], [new T.CylinderGeometry(.016, .016, .05, 6), 3, s * .30, c * .30, -.016, HPI, 0, 0, .8]); } var m = made(p); m.position.copy(out(1.20, 59.52)); m.rotation.y = .262; L.root.add(m); shell.push(m); return m; }
    // the only good lamp left on the island goes where it was made to go
    function* relight() {
      var gx = -331.2, gz = 126.5, reach = { r: { p: vec(0, 0, 0), w: 0 } }, pull = 0; setSail(); if (night === 0) power(false); if (SR.Audio) { SR.Audio.through('tern', 'helm'); }
      yield* scene(function* () {
        P.god = true; P.frozen = true; P.weak = 0; P.auto = null; P.place(-328.24, 57.18, 128.63, 2.768); Cam.snap(2.77, 0); P.hp = 60; P.visor = 1; SR.fade(1, .01); SR.fade(0, .5); drift(vec(-329.0, 59.3, 131.0), vec(-328.95, 59.15, 130.75), vec(-215, 20, -160), vec(-215, 22, -160), 4, 42); yield 1.9; drift(vec(-328, 59, 124), vec(-328, 59, 124), vec(-128, 2, -470), vec(-104, 2, -470), 5, 11); yield 1.3; if (SR.talking) yield function () { return !SR.talking; }; yield .2; var out = vec(-150, 6, -330), own = function () { return P2.copy(P.suit.lens).addScaledVector(P.suit.chestF, .85); }; P.place(gx, 57.18, gz, 2.95); P.watch = out; P.actor.face.mood = 'worry'; face(P, { to: out, side: .34, d: 2.15, fov: 33, h: -.10, push: .10 }); yield .9; P.watch = own; P.actor.face.mood = null; yield .55; yield say('c4_41'); yield .2; say('c4_42'); yield 1.5; P.watch = out; face(P, { to: out, side: -.24, d: 1.45, fov: 30, push: .16, sec: 3.4 }); if (SR.talking) yield function () { return !SR.talking; }; yield .45; yield say('c4_43'); yield .45;
        // out it comes
        P.reach = reach; P.watch = own; var F0 = function () { return P.suit.chestF; }; shot(function () { var c = P.suit.lens, d = F0(); return P0.set(c.x + d.x * 1.5 - d.z * .62, c.y + .20, c.z + d.z * 1.5 + d.x * .62); }, function () { return P1.copy(P.suit.lens).setY(P.suit.lens.y + .17); }, 37); P.led = function () { reach.r.p.copy(P.suit.lens).addScaledVector(F0(), .07 + .34 * pull); reach.r.p.y += .10 * pull; }; yield tween(.8, function (k) { reach.r.w = k; }); snd('lensRing'); yield .35; lens = makeLens(); part(false); P.dark = .55; snd('suitPower', { rate: .55, vol: .7 }); yield tween(1.2, function (k) { pull = k; }); P.dark = 1; yield .5;
      }, 'lamp');
      P.dark = 1; part(false); P.led = null; if (!lens) lens = makeLens(); cradle(); yield* carry();
      // and wind it up. The oldest job there is on this island: the great glass goes round because somebody turns a handle
      var arm = { r: { p: vec(0, 0, 0), w: 1, fd: vec(-.15, .1, -1), pm: vec(1, 0, -.1) } }; P.frozen = true; P.lame = 0; P2.copy(out(3.08, 57.18, -.40)); P.place(P2.x, 57.18, P2.z, PI + .262 - .25); P.reach = arm; lens.at = out(1.18, 59.52); lens.halo.k = .45; lens.lit.k = 1.2; goal('Wind it up');
      yield SR.Build.play('turn', { at: vec(HX, 58.20, HZ), yaw: PI + .262, noKit: true, cut: true, eye: out(5.6, 59.35, 1.55), see: out(.9, 59.02, -.10), fov: 48, sec: 6, each: function (k, sp, dt, g) { arm.r.p.copy(g.knob); arm.r.p.x += UX * .05; arm.r.p.z += UZ * .05; arm.r.p.y -= .02; P.actor.shift.x = Math.sin(g.a) * -.05; P.actor.shift.y = Math.min(0, Math.cos(g.a) * .05 - .03); power(Math.max(.02, .9 * k * k)); L.penny = .06 + .55 * k; L.turnK = .15 * k + 2.2 * sp * (.25 + .75 * k); lens.halo.s = .6 + 1.5 * k; lens.lit.k = 1.2 + 5 * k; if (sp > .3 && Math.random() < dt * 5 * sp) F.sparks(HX, 58.2, HZ, UX, .3, UZ, 2, { speed: 2 }); } });
      goal(null); P.actor.shift.set(0, 0, 0); P.reach = null; dropLens(); L.turnK = null;
      // and there it is
      power(true); L.penny = 1.25; hold1 = F.hold({ pos: C0, k: 26, col: [1, .84, .55], r: 60 }); if (SR.settings.flashes) SR.R.flash.set(.2, .17, .11); F.light(C0, 160, 1.2, [1, .85, .55], 120); snd('lampOn'); snd('bwLampOn', { vol: .7 }); snd('beamFire', { vol: .7 }); Cam.shake(.4); music('home', .5);
      yield* scene(function* () {
        P.watch = null; P.visor = 1; drift(vec(-262, 47, 34), vec(-268, 52, 26), vec(-330, 56, 130), vec(-331, 58, 130), 4.6, 46); yield 2.2;
        // one after another, they see it
        var b = fleet[3]; fleet.forEach(function (q, i) { q.turnAt = G.time + 1.3 + i * .28; q.p.x += -b.p.x - 150; q.p.z += -b.p.z - 330; }); fleet.forEach(function (q) { q.put(q.p.x, q.p.z, q.want = Math.atan2(-120 - q.p.x, -214 - q.p.z)); }); snd('ferryHorn', { vol: .35, rate: 1.5 }); follow(vec(b.p.x + 6.5, 3.6, b.p.z - 12), vec(b.p.x + 9, 3.2, b.p.z - 4), function () { return P1.set(b.p.x + Math.sin(b.yaw) * 16, 5.5, b.p.z + Math.cos(b.yaw) * 16); }, 6, 52); yield .4; SR.run(function* () { for (var j = 0; j < 3; j++) { P2.set(b.p.x, 9, b.p.z - 4); F.light(P2, 46, .7, [1, .86, .6], 44); yield 1.7; } }, 'sweep'); say('c4_44'); yield 1.9; snd('ferryHorn', { vol: .45, rate: 1.75 });
        drift(vec(b.p.x - 40, 34, b.p.z - 96), vec(b.p.x - 20, 40, b.p.z - 100), vec(b.p.x + 40, 0, b.p.z + 40), vec(b.p.x + 66, 0, b.p.z + 46), 5, 52); yield .9; snd('ferryHorn', { vol: .5, rate: 1.3 }); yield 1.3;
      }, 'fleet');
      // and Kit has a moment to look at it: eleven lights, coming home
      if (hold1) hold1.k = 7; P.face = null; P.pose = null; P.visor = 0; P.lame = 1.2; P.place(-328.45, 57.18, 130.9, 2.77); P.frozen = false; Cam.snap(2.77, -.06); if (SR.Audio) SR.Audio.through('tern', 'radio'); snd('ferryHorn', { vol: .25, rate: 1.62 }); var tw = 0; yield function (dt) { tw += dt; rail(); return tw > .8; }; say('c4_45'); yield function (dt) { tw += dt; rail(); return tw > 5.2; }; P.lame = 0;
    }
    // something has come up out of the sea to look at it
    function* claw() {
      var gx = -331.2, gz = 126.5, y0 = .571, B = bw = SR.Breakwater(-345, 109.8, { yaw: y0, floor: 21, scale: 2.1, hold: true }), sweep = F.hold({ pos: vec(-339.5, 65, 117.5), k: 0, col: [1, .86, .6], r: 44 }), fill = F.hold({ pos: vec(-333.4, 60.4, 123.6), k: 0, col: [.72, .84, 1], r: 9 }), up = 0, grab = 0, close = 0, a = B.arms.l, r = B.arms.r; B.dry = true; B.unlit = true; B.go('act'); B.lift = -46; B.wet = 1; P.lockOff = true; var hand = vec(0, 0, 0);
      B.lead = function (Q, dt) { // up over the edge of the gallery, then one hand
        B.lift = B.liftTo = M.lerp(-46, 0, M.smooth(up)); B.wet = 1; B.pitTo = .05 + .10 * grab; r.to.set(-8.6, 13.5 + Math.sin(B.t * .8) * .3, 7.5); r.w = 2; var lx = -332, lz = 130, ly = 59.4; if (grab <= 0) a.to.set(9.4, 15.5, 8.5); else { P4.set(lx, ly, lz); P4.y += M.lerp(9, .6, grab); B.grasp(a, P4, a.to, 15); } a.w = 1.7; a.jawTo = M.lerp(1.15, .12, close); if (Math.random() < dt * 9) { B.at(P0.set(M.rnd(-3.5, 3.5), M.rnd(13, 18), M.rnd(2, 9)), P1); F.p({ x: P1.x, y: P1.y, z: P1.z, vx: 0, vy: -3, vz: 0, life: 1.4, s0: .4, s1: 1.6, r: .75, g: .82, b: .85, a: .4, grav: 13, drag: .3, tile: F.TILE.SPLASH, look: 1, mode: 1, stretch: .05 }); } var an = M.wrap(L.beamAt - Math.atan2(-13, -20.2)), k = Math.max(Math.exp(-an * an * 5), Math.exp(-Math.pow(M.wrap(an + PI), 2) * 5)); sweep.k = (.6 + 6 * k) * M.sat(up * 2) * (L.penny ? 1 : 0); };
      yield* scene(function* () {
        P.frozen = true; P.dark = 1; P.visor = 1; music(null, .8); P.place(gx, 57.18, gz, 2.75); P.watch = function () { return P2.set(-339, 57 + 8 * M.smooth(up), 118); }; P.actor.face.mood = 'awe'; follow(vec(-329.3, 58.55, 124.0), vec(-329.6, 58.6, 124.4), head(P, -.02), 4, 34); snd('bwGroan', { vol: .8, rate: .8 }); yield .8; P.face = M.wrap(y0 + PI); Cam.shake(.3); snd('bwChain', { vol: .7 }); yield .7;
        var rise = tween(4.2, function (k) { up = k; }, function (x) { return x; }); snd('bwHorn', { rate: .7 }); follow(vec(-328.6, 59.0, 129.7), vec(-328.9, 58.7, 129.3), function () { return P1.set(-343, 57 + 5 * M.smooth(up), 111); }, 5, 58); Cam.shake(.5); yield 2.4; snd('bwGroan'); Cam.shake(.4); if (SR.Audio) SR.Audio.through('vane', 'horn'); SR.R.strike(P0.set(-.55, .3, -.8), 1.2); snd('thunder', { vol: .8 }); music('eye', 1); yield say('c4_30'); yield rise; fill.k = 2.4; shot(vec(-331.75, 58.86, 124.55), head(P, -.03), 31); yield say('c4_31'); follow(vec(-329.45, 58.0, 127.35), vec(-329.55, 58.15, 127.45), function () { return P1.set(-344, 65.6, 111); }, 6, 47); SR.R.strike(P0.set(-.6, .3, -.75), 1); yield say('c4_32'); fill.k = 0;
        // one hand
        follow(vec(-327.8, 58.0, 133.8), vec(-328.2, 57.7, 133.6), function () { return P1.set(-332.4, 61.2, 128.6); }, 4, 62); var g1 = tween(2.0, function (k) { grab = k; }); snd('bwChain'); yield g1; yield tween(.34, function (k) { close = k; });
        // and it is gone
        whole(false); power(false); L.penny = false; F.drop(hold1); hold1 = null; snd('bwLamp', { vol: .5 }); snd('ferryGroan', { rate: 1.3 }); snd('boom'); snd('shutterOpen', { rate: .5 }); SR.hitstop(.1); SR.slow(.3, 1.2); Cam.shake(1); F.boom(C0, 5, { noMark: true }); F.sparks(C0.x, C0.y, C0.z, 0, 1, 0, 60, { speed: 18 }); for (var i = 0; i < 26; i++) shard(); lens = makeLens(); lens.halo.k = 1; lens.halo.s = 2.4; lens.halo.max = 9; lens.halo.far = .02; lens.lit.k = 16; lens.lit.r = 34; lens.scale.setScalar(3); lens.fist = true; B.at(P0, P1); P.pose = null; P.face = null; P.frozen = false; P.knock(vec(17, 11, -36), 8); P.adrift = 2.7; P.god = true; follow(vec(-312.5, 61.6, 139), vec(-310.5, 62.4, 140), function () { return P1.set(-333, 60.8, 128); }, 1.4, 54); grab = .75; yield .95;
        var t = 0; shot(function () { return P0.set(P.cpos.x + 1.5, P.cpos.y - 1.3, P.cpos.z - 3.9); }, function () { return P1.set(P.cpos.x, P.cpos.y + .5, P.cpos.z); }, 50); if (SR.Audio) SR.Audio.through('tern', 'radio'); say('c4_35'); yield function (dt) { t += dt; grab = Math.max(0, .75 - t * .6); return P.pos.y < 1.2 || t > 5; }; F.splash(P.pos.x, 0, P.pos.z, 4); at('splashL', P.pos, { k: 4 }); P.frozen = true; P.actor.root.visible = false;
        // the only light on the coast walks away with it
        dropLens(); B.dispose(); B = bw = SR.Breakwater(-352, 8, { yaw: 2.5, floor: -15, scale: 2.1, hold: true }); B.go('act'); B.lift = B.liftTo = 0; B.wet = 1; B.stage = 'body'; snd('bwLampOn'); B.lead = function () { B.liftTo = 0; B.rate = .55; B.fwd = 5.5; B.rate = 0; B.rest('l'); B.rest('r'); B.L.d.set(Math.sin(B.yaw), -.16, Math.cos(B.yaw)); B.L.m = 'seek'; }; follow(vec(-292, 2.6, -96), vec(-294, 2.9, -92), function () { return P1.set(B.pos.x * .75 - 332 * .25, 25, B.pos.z * .75 + 30); }, 5, 48); yield 2.0; snd('bwHorn', { rate: .75, vol: .7 }); SR.fade(1, 1.1); yield 1.3;
      }, 'claw');
      SR.fade(1, .01); if (bw) { bw.dispose(); bw = null; } F.drop(sweep); F.drop(fill); P.adrift = 0; power(false); if (hold1) F.drop(hold1); hold1 = null; dropLens(); fleet.forEach(function (b) { b.end(); }); fleet = []; whole(false); music(null, .5); P.actor.root.visible = true; if (SR.talking) yield function () { return !SR.talking; };
    }
    // the great lens was an inch thick. It comes down in lumps
    function lump() { if (!CHIP.g) { var g = new T.TetrahedronGeometry(1, 0); g.userData.keep = true; CHIP.g = SR.Rig.bake([[g, 7, 0, 0, 0, 0, 0, 0, 0]]); CHIP.g.userData.keep = true; CHIP.m = SR.Rig.material({ key: 'g', dirt: 0, zones: { 7: { c: 0x9fc0b2, r: .05, k: 1, m: .1 } } }); CHIP.m.userData.keep = true; CHIP.m.userData.u.uGlow.value[0].set(1, .8, .5, .5); } return new T.Mesh(CHIP.g, CHIP.m); }
    function shard() { var m = lump(), k = M.rnd(.05, .26), an = Math.random() * 6.28; m.scale.set(k, k * M.rnd(.3, .7), k * M.rnd(.8, 1.6)); m.position.set(C0.x + Math.sin(an) * 1.6, C0.y + M.rnd(-1, 1), C0.z + Math.cos(an) * 1.6); L.root.add(m); SR.Foes.toss(m, vec(Math.sin(an) * M.rnd(3, 13) + 4, M.rnd(1, 9), Math.cos(an) * M.rnd(3, 13) - 4), 6, { r: k * .5, ws: M.rnd(3, 9) }); }

    // ================================================================ 6  the boathouse
    var LX = -303.69, LZ = 76.6, KX = -299.2, KZ = 66.6;      // the lens stand, and where Morwenna got to with the winch
    function* glass() {
      W.nav = null; power(false); whole(false); L.doors(.0); L.gantry(1); L.storm = true; P.place(KX, 4.6, KZ, .12); P.slump = true; P.dark = 1; P.visor = 1; P.lame = 1.35; P.weak = 0; all(false); P.sky = .0001; P.charge = 0; P.god = true; P.hp = P.hpMax; P.frozen = true; P.pose = null; P.face = null; P.lens(false); P.auto = null; P.S.stun = 0; if (SR.Audio) { SR.Audio.through('mor', 'room'); SR.Audio.through('tern', 'radio'); } ket.suit.mat.userData.u.uGlow.value[0].w = 0; if (boat) { boat.g.visible = false; boat.light.on = 0; }
      mor = SR.Foes.friend('morwenna', KX + .15, 4.6, KZ + 1.15, { yaw: PI + .1, say: 'mor' }); mor.watch = function () { return P; }; mor.low = true; var bit = SR.Bird.glass(); L.root.add(bit); bit.visible = false; shell.push(bit); var hands = mor.a.handAt = { l: { p: vec(0, 0, 0), w: 0, pole: null, q: null }, r: { p: vec(0, 0, 0), w: 0, pole: null, q: null } }, offer = 0;
      lantern = F.halo({ pos: vec(KX + 1.25, 4.95, KZ + .9), s: .5, col: [3.2, 2.1, .9], k: 1, far: .006, max: 1.4, flick: .12 }); var lit = F.hold({ pos: lantern.pos, k: 3.2, col: [1, .72, .38], r: 9 }), can = lamp(); can.position.copy(lantern.pos).setY(4.6);
      mor.show = function () { if (!offer) return; var y = mor.a.root.position.y, s = Math.sin(mor.yaw), c = Math.cos(mor.yaw); P0.set(mor.a.root.position.x + s * .42, y + 1.06, mor.a.root.position.z + c * .42); hands.l.p.copy(P0).add(P1.set(c * .085, -.03, -s * .085)); hands.r.p.copy(P0).add(P1.set(-c * .085, -.03, s * .085)); hands.l.w = hands.r.w = offer; bit.visible = offer > .4; bit.position.copy(P0); bit.lookAt(P1.copy(P0).add(P2.set(s, .55, c))); };
      yield* scene(function* () {
        var eyes = function () { P.actor.bones.Head.getWorldPosition(P2); return P0.copy(P2).add(P3.set(.02, .08, .14)).clone(); }; P.actor.root.visible = false; SR.fade(1, .01); yield .5; shot(eyes, head(mor, -.02), 50); say('c4_36'); yield .3; SR.fade(.3, .5); yield .6; yield SR.fade(1, .25); SR.fade(0, .7); yield .8; P.actor.root.visible = true; P.watch = mor; face(P, { to: mor, side: 1.0, d: 1.5, h: .04, fov: 32, sec: 3 }); yield .25; yield say('c4_37'); yield .2; over(P, mor, { side: 1, far: .75, wide: .40, h: .06, fov: 40, sec: 4 }); offer = .001; tween(.9, function (k) { offer = Math.max(.001, k); }); yield .3; yield say('c4_38'); P.watch = function () { return bit.position; }; shot(function () { return P0.copy(bit.position).add(P1.set(-.12, .26, -.42)).clone(); }, function () { return P1.copy(bit.position); }, 32); yield .9; face(P, { to: mor, side: -.92, d: 1.45, h: 0, fov: 31 }); yield say('c4_39'); P.watch = mor; yield .4;
      }, 'glass');
      // up, in a suit with nothing in it, and as far as the bench
      offer = 0; hands.l.w = hands.r.w = 0; bit.visible = false; P.actor.root.visible = true; P.slump = false; P.frozen = false; mor.show = null; mor.a.handAt = null; mor.low = false; mor.stop(); mor.pos.set(-300.4, 4.6, 78.6); mor.pp.copy(mor.pos); mor.a._fresh = 3; lantern.pos.set(-302.6, 5.72, 78.1); can.position.set(-302.6, 5.37, 78.1); Cam.snap(-.35, -.04); goal('Get to the lens stand', vec(LX - .3, 5.6, LZ), { near: 1 }); SR.Hud.tip('{move}: it weighs what it weighs', 6); var there = { done: false }; SR.after(2.2, function () { say('c4_47'); say('c4_48'); }); SR.Use.add({ pos: vec(LX, 5.6, LZ), r: 1.9, h: 2.4, label: 'Seat the glass', act: function () { there.done = true; } }); yield there; goal(null); SR.Hud.tip(null);
      P.frozen = true; P.lame = 0; P.place(LX + .2, 4.6, LZ, -HPI); var J = L.X.jobs.lens; P.actor.root.visible = false; yield SR.Build.play('lens', { at: vec(J.at[0], J.at[1], J.at[2]), yaw: J.yaw, noKit: true, cut: true, make: function () { return SR.Bird.glass(); } }); P.actor.root.visible = true;
      // it takes
      P.wear(SR.Bird.glass()); P.lens(true); P.charge = .3; mor.watch = function () { return P; }; Cam.snap(HPI, -.02);
      yield* scene(function* () { P.place(-301.4, 4.6, 74.6, PI * .9); P.pose = 'ease'; shot(function () { return P0.copy(P.suit.lens).addScaledVector(P.suit.chestF, 1.5).add(P1.set(.3, .10, 0)).clone(); }, function () { return P1.copy(P.suit.lens).setY(P.suit.lens.y + .10).clone(); }, 36); yield .5; P.dark = .6; snd('suitPower', { rate: .8 }); yield .35; P.dark = 1; yield .25; P.dark = 0; snd('suitPower'); snd('coil', { vol: .6 }); F.light(P.suit.lens, 7, .9, [1, .62, .28], 8); F.glow(P.suit.lens.x, P.suit.lens.y, P.suit.lens.z, 1.5, [3.2, 1.6, .45], .35); Cam.shake(.25); yield .9; P.visor = 0; snd('suitVisor'); yield .5; });
      F.drop(lit); if (SR.Audio) SR.Audio.through('tern', 'helm'); P.pose = null; P.frozen = false; P.place(-300.3, 4.6, 70.5, PI); Cam.snap(PI, -.02); SR.Hud.boot(2.6, { name: 'Kittiwake', list: [['Lamp', 'borrowed'], ['Glass', 'cracked'], ['Ten minutes', 'or so']] }); snd('doorsOpen'); tween(2.2, function (k) { L.doors(M.smooth(k)); }); yield .5; yield say('c4_40');
    }
    function lamp() { var g = made([[new T.CylinderGeometry(.09, .10, .05, 12), 4, 0, .025, 0, 0, 0, 0, .7], [new T.CylinderGeometry(.05, .085, .05, 12), 4, 0, .43, 0, 0, 0, 0, .7], [new T.TorusGeometry(.075, .008, 5, 16), 4, 0, .53, 0, 0, 0, 0, .7]].concat([0, 1, 2, 3].map(function (i) { var a = i * HPI + .6; return bar(vec(Math.sin(a) * .075, .04, Math.cos(a) * .075), vec(Math.sin(a) * .06, .42, Math.cos(a) * .06), .007, .007, 4, 5); }))); L.root.add(g); return g; }

    // ---------------------------------------------------------------- and somewhere to fill it
    function* fill() {
      wall.k = 1; all(false); P.sky = .0001; P.charge = .3; P.stormT = 1e6; L.storm = true; P.god = false; P.planted = false; music('fly', 2); heat(0);
      // on foot as far as the slip: under this roof there is nowhere to fly to
      goal('Out through the doors', vec(-300, 6.2, 55), { near: 2 }); yield function () { return P.pos.z < 59.5 || Math.abs(P.pos.x + 300) > 12; }; P.can.fly = P.can.jump = P.can.dash = P.can.storm = true; goal('Climb into the storm', vec(-300, 118, -30)); SR.Hud.tip('Hold {jump} to rise, {sprint} to fly', 7, function () { return P.mode === 'fly' && P.pos.y > 30; }, 'once'); var got = false; L.on('stormCatch', function () { got = true; });
      yield function () { return P.pos.y > 62; }; goal('Fill it up'); P.stormT = 0; SR.Hud.tip('Hold {storm}', 60, function () { return got; }); heat(1); yield function () { P.stormT = Math.min(P.stormT, .3); return got; }; goal(null);
      yield* scene(function* () {
        P.god = true; P.frozen = true; P.S.storm = 0; P.S.drink = 0; var p = P.cpos, a = Math.atan2(p.x + 300, p.z - 120) + .5; P.catchStorm(); P.S.stormT = .2; P.auto = { storm: 1 }; shot(function () { return P0.set(p.x + Math.sin(a) * 13, p.y - 5.5, p.z + Math.cos(a) * 13).clone(); }, function () { return P1.set(p.x, p.y + 2.2, p.z).clone(); }, 56); yield 1.0;
        for (var i = 0; i < 4; i++) { P2.copy(P.suit.fist.r); F.bolt(P1.set(p.x + M.rnd(-70, 70), 300, p.z + M.rnd(-70, 70)), P2, { w: 1.1 + i * .3, life: .4, fork: 6, k: 1.7, col: [1.7, 2.5, 5], flick: .05 }); F.light(P2, 34, .4, [.65, .8, 1], 40); SR.R.strike(P3.set(M.rnd(-1, 1), .5, M.rnd(-1, 1)), .4); snd('lightningBig', { rate: 1 - i * .06 }); snd('charge', { rate: 1 + i * .1 }); Cam.shake(.6); if (SR.settings.flashes) SR.R.flash.set(.06, .08, .12); F.ring(p.x, p.y, p.z, .5, 16 + i * 6, .6, [.7, 1.4, 3.2], { face: true, a: .3 }); P.charge = P.chargeMax * (i + 1) / 4; yield .62 - i * .08; }
        say('x_full2'); shot(function () { return P0.set(p.x - .9, p.y + .95, p.z - 2.3).clone(); }, function () { return P1.set(p.x, p.y + .5, p.z).clone(); }, 36); P.auto = null; P.S.storm = 0; Cam.yaw = Math.atan2(150 - p.x, -1150 - p.z); yield 1.7;
        // toward the wall
        var y = Math.atan2(150 - p.x, -1150 - p.z), b = p.clone(); P.place(b.x, b.y - .95, b.z, y); Cam.snap(y, .02); P.frozen = false; P.S.stun = 0; P.auto = { x: 0, y: 1, sprint: 1 }; P.can.fly = true; shot(vec(b.x - Math.sin(y) * 7 + 2.4, b.y + 1.1, b.z - Math.cos(y) * 7), function () { return P1.copy(P.cpos); }, 60); snd('sonic', { vol: .8 }); yield 1.6; SR.fade(1, .8); yield .9;
      });
      SR.fade(1, .02); P.auto = null; P.frozen = true; yield .4; P.vel.set(0, 0, 0); P.place(-300, 96, 40, 2.8); SR.Menu.done([['Wreckers out cold', SR.Menu.kos || stat.ko], ['The Marigold, off the rocks', stat.gap ? stat.gap.toFixed(1) + ' m' : '–']], { a: .5, h: -1.0, d: 4.8 });
    }

    function story(cp) { return function* () { if (cp < 1) yield* quay(); if (cp < 2) yield* square(); if (cp < 3) yield* gunboats(); if (cp < 4) yield* marigold(); if (cp < 5) yield* chase(); if (cp < 6) yield* limp(); yield* glass(); yield* fill(); }; }

    // ================================================================ every step, every frame
    function step(L_, dt) {
      if (boat && boat.g.visible) boat.move(dt); strikes.step(dt); if (fleet.length) sail(dt);
      if (sheers) { sheers.step(dt); if (P && P.push && P.push.up && sheers.mode === 'held') { under(sheers); if (sheers.blast) downwash(sheers, dt); } }
      if (ferry) { if (ferry.hold) holdStep(dt); else { if (ferry.drift) { ferry.gap = Math.max(30, ferry.gap - ferry.drift * dt); setGap(0); } if (ferry.away > 0) { ferry.away = M.damp(ferry.away, 0, .25, dt); ferry.p.addScaledVector(LF, -ferry.away * dt); } if (ferry.ahead) { ferry.spd = M.damp(ferry.spd || 0, ferry.ahead, .5, dt); ferry.p.x += Math.sin(ferry.yaw) * ferry.spd * dt; ferry.p.z += Math.cos(ferry.yaw) * ferry.spd * dt; if (ferry.p.x < S('ferrySafe')[0] - 60) ferry.ahead = .01; } ferry.step(dt); } }
    }
    function draw(L_, dt, real, al) {
      al = al == null ? 1 : al; if (wall.k) wall.draw(dt); if (boat && boat.g.visible) { boat.draw(al); boat.lamp(dt); } else if (boat) boat.light.draw(dt);
      if (ferry) { ferry.draw(al); ferry.lit.forEach(function (h) { ferry.g.localToWorld(h.pos.set(4.0, 6.5, h.z)); h.k = M.damp(h.k, .5, 1.2, dt); }); }
      if (sheers) sheers.draw(al, dt); fleet.forEach(function (b) { b.draw(al); b.g.localToWorld(b.halo.pos.set(0, 5.4, .4)); }); if (P && P.led) P.led(); if (mor && mor.show) mor.show(); if (vane && vane.show) vane.show();
      if (lens) { if (lens.fist && bw) { bw.hand(bw.arms.l, P0); lens.position.copy(P0); } else if (P.reach) { lens.position.copy(lens.at || P.reach.r.p); P1.copy(lens.position).add(P.suit.chestF); lens.lookAt(P1); } else if (lens.at) lens.position.copy(lens.at); lens.halo.pos.copy(lens.position); }
    }
    // two jets at full stretch, a man's height above the water
    function downwash(c, dt) { var x = c.p.x, z = c.p.z, y = sea(x, z); c.wash = (c.wash || 0) - dt; while (c.wash <= 0) { c.wash += .010; var a = Math.random() * 6.283, r = M.rnd(.5, 2.2); F.spray(x + Math.sin(a) * r, y + .2, z + Math.cos(a) * r, Math.sin(a) * M.rnd(7, 15), M.rnd(2, 6), Math.cos(a) * M.rnd(7, 15), 1.5, 1); if (Math.random() < .16) F.foam(x + Math.sin(a) * r * 2, y, z + Math.cos(a) * r * 2, 3.4); if (Math.random() < .10) F.ring(x, y + .12, z, .8, 8, .7, [.62, .7, .72], { look: 1, a: .35 }); } Cam.shake(dt * 1.6); }
    L.peek = function () { return { ferry: ferry, hold: hold, boat: boat, fleet: fleet, bw: bw, sheers: sheers, crew: crew, boats: boats, wisps: wisps, men: men, stat: stat, lens: lens }; };   // for the test pilots
    L.scenes = { quay: quay, square: square, gunboats: gunboats, marigold: marigold, chase: chase, meet: meet, limp: limp, relight: relight, claw: claw, glass: glass, fill: fill }; return L;
  };
})();
