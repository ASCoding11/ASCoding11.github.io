/* Motion Lab: Play mode. The character you tuned, on a small practice yard: a ramp, steps, boxes to jump on, a punch bag, sparring
   dummies that react, and targets to throw at. Everything it does comes from MotionKit.Actor and the character's kit, so what you
   feel here is what a game would get. */
(function () {
  'use strict';
  var T = window.THREE, MK = window.MotionKit, MF = window.MotionFigure, L = window.Lab, st = L.stage, snd = L.sound, m = MK.math, O = st.orbit, C = MF.color, P = L.play = {}, h, $ = function (s) { return document.querySelector(s); };
  var world = null, me = null, fig = null, on = false, cast = 0, dummies = [], balls = [], targets = [], bag = null, keys = {}, stick = [0, 0], slow = false, sprint = false, lastId = null, combo = 0, comboT = 0, score = 0, aimT = 0, lunge = null, loading = 0, v3 = new T.Vector3();
  function turn(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

  // ---------------------------------------------------------------- the yard
  var SOLID = [];                                    // x, z, half width, half depth, height; a slope climbs from its -z edge to its +z edge
  function mat(c, r) { return new T.MeshStandardMaterial({ color: C(c), roughness: r === undefined ? 0.85 : r }); }
  function box(x, z, w, d, H, c) { var b = new T.Mesh(new T.BoxGeometry(w, H, d), mat(c)); b.position.set(x, H / 2, z); b.castShadow = b.receiveShadow = true; world.add(b); SOLID.push({ x: x, z: z, w: w / 2, d: d / 2, h: H }); }
  function slope(x, z, w, d, H, c) { var s = new T.Shape(); s.moveTo(-d / 2, 0); s.lineTo(d / 2, 0); s.lineTo(d / 2, H); s.lineTo(-d / 2, 0); var g = new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: false }); g.rotateY(-Math.PI / 2); g.translate(w / 2, 0, 0); var b = new T.Mesh(g, mat(c)); b.position.set(x, 0, z); b.castShadow = b.receiveShadow = true; world.add(b); SOLID.push({ x: x, z: z, w: w / 2, d: d / 2, h: H, slope: true }); }
  function top(s, x, z) { return s.slope ? s.h * m.clamp((z - s.z + s.d) / (2 * s.d), 0, 1) : s.h; }
  // the highest thing under (x, z) that someone standing at height y could be on
  function ground(x, z, y, step) { var g = 0; for (var i = 0; i < SOLID.length; i++) { var s = SOLID[i]; if (Math.abs(x - s.x) > s.w || Math.abs(z - s.z) > s.d) continue; var t = top(s, x, z); if (t <= y + step && t > g) g = t; } return g; }
  function walls(a, r) { var i, p = a.pos; for (i = 0; i < SOLID.length; i++) { var s = SOLID[i], cx = m.clamp(p[0], s.x - s.w, s.x + s.w), cz = m.clamp(p[2], s.z - s.d, s.z + s.d); if (top(s, cx, cz) <= p[1] + (a.air ? 0.2 : 0.42)) continue; var dx = p[0] - cx, dz = p[2] - cz, d = Math.hypot(dx, dz); if (d >= r) continue; if (d > 1e-4) { p[0] = cx + dx / d * r; p[2] = cz + dz / d * r; } else { var ax = s.w - Math.abs(p[0] - s.x), az = s.d - Math.abs(p[2] - s.z); if (ax < az) p[0] = s.x + Math.sign(p[0] - s.x || 1) * (s.w + r); else p[2] = s.z + Math.sign(p[2] - s.z || 1) * (s.d + r); } } }
  function push(p, x, z, r) { var dx = p[0] - x, dz = p[2] - z, d = Math.hypot(dx, dz); if (d < r && d > 1e-4) { p[0] = x + dx / d * r; p[2] = z + dz / d * r; } }
  function build() {
    world = new T.Group(); st.scene.add(world); var A = 0xb9c4d2, B = 0x8fa6c4, D = 0xe0b48a, i;
    slope(-6, 3, 2.4, 4, 1.1, B); box(-6, 6, 2.4, 2, 1.1, B);      // the ramp and the deck it leads to
    for (i = 0; i < 5; i++) box(-6, 7.15 + i * 0.3, 2.4, 0.3, 1.1 - (i + 1) * 0.1833, A);      // steps down the far side
    box(4.6, 5, 1.6, 1.6, 0.35, D); box(6.6, 5, 1.6, 1.6, 0.7, D); box(8.6, 5, 1.6, 1.6, 1.15, D);
    // the bag: a post, an arm and a swinging weight
    var post = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 2.7, 12), mat(0x3a4454, 0.5)), arm = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 1, 10), mat(0x3a4454, 0.5)), foot = new T.Mesh(new T.CylinderGeometry(0.42, 0.46, 0.07, 24), mat(0x3a4454, 0.6)); post.position.set(3.2, 1.35, -2.6); arm.rotation.z = Math.PI / 2; arm.position.set(2.72, 2.66, -2.6); foot.position.set(3.2, 0.035, -2.6); [post, arm, foot].forEach(function (q) { q.castShadow = true; world.add(q); });
    bag = { x: 2.25, z: -2.6, g: new T.Group(), a: [0, 0], v: [0, 0] }; bag.g.position.set(2.25, 2.66, -2.6); var rope = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.55, 6), mat(0x20262f)); rope.position.y = -0.27; var sk = new T.Mesh(new T.CapsuleGeometry(0.19, 0.95, 8, 22), mat(0xb8402c, 0.55)); sk.position.y = -1.2; sk.castShadow = true; var band = new T.Mesh(new T.CylinderGeometry(0.194, 0.194, 0.07, 24), mat(0xf0ece2)); band.position.y = -1.0; bag.g.add(rope, sk, band); world.add(bag.g);
    [[-3.4, -9, 1.3], [0, -11, 1.75], [3.4, -9.5, 2.3]].forEach(function (p) { var g = new T.Group(), f = new T.Mesh(st.over.pad.geometry, st.over.pad.material), po = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, p[2], 8), mat(0x3a4454)); f.scale.set(2.3, 2.3, 1); f.castShadow = true; g.position.set(p[0], p[2], p[1]); po.position.set(p[0], p[2] / 2, p[1] - 0.06); g.add(f); world.add(g, po); targets.push({ g: g, p: [p[0], p[2], p[1]], a: 0, v: 0 }); });
  }

  // ---------------------------------------------------------------- who is in it
  function ready(a) { a.ground = function (x, z) { return ground(x, z, a.pos[1], a.air ? 0.2 : 0.42); }; return a; }
  function roster() { return [{ name: L.S.name || 'Yours', mine: true }].concat(MK.CHARACTERS); }
  function kitOf(c) { if (c.mine) return L.kit(); var k = {}, e = MK.mix(c.style, 1), r, one = function (id) { return { move: id, sliders: e }; }; for (r in MK.KIT) { if (r === 'all') continue; var v = (c.roles || {})[r] || MK.KIT[r]; k[r] = Array.isArray(v) ? v.map(one) : one(v); } return k; }
  function enter(i) {
    var c = roster()[i] || roster()[0], mine = ++loading; cast = i; hud(); return (c.mine ? st.figure(L.S.body, L.S.props, L.S.looks) : st.figure(c.body, c.props || {}, c.looks || {})).then(function (f) {
      if (mine !== loading || !on) { f.dispose(); return; } var old = me; if (fig) fig.dispose(); fig = P.fig = f; st.scene.add(f.group); me = P.me = ready(new MK.Actor(f.body, kitOf(c))); if (old) { me.pos = old.pos.slice(); me.yaw = old.yaw; me.pos[1] = Math.max(me.pos[1], ground(me.pos[0], me.pos[2], me.pos[1], 0.42)); } else { me.pos = [0, 0, 1.2]; me.yaw = Math.PI; }
      me.on = event; var k = me.kit, held = [].concat(k.light, k.heavy).map(function (x) { return L.HOLD[x.move]; }).filter(Boolean)[0]; st.hold(f, held || null); fig.gravity = 1; O.y = Math.max(0.55, f.height * 0.62); if (me.missing.length) L.toast('Not a loop, so the usual one is used: ' + me.missing.join(', '));
    }, function (e) { L.toast('That body could not be made: ' + e.message); });
  }
  var SPOT = [[-2.6, -2.4], [-5, -4.4], [-2.1, -5.4]];
  var round = 0; function sparring() { var mine = ++round; ['dummy', 'dummy', 'blocks'].forEach(function (id, i) { st.figure(id, i === 1 ? { height: 78, muscle: 80, torso: 66 } : {}, [{ skin: 0x47505f, pants: 0xe0482f }, { skin: 0x5f7fa3, pants: 0xf0ece2 }, {}][i], 2).then(function (f) { if (!on || mine !== round) { f.dispose(); return; } st.scene.add(f.group); var a = ready(new MK.Actor(f.body, { idle: 'idle', hurt: ['hitChest', 'hitHead'], ko: i === 1 ? 'knockback' : 'ko' })); a.pos = [SPOT[i][0], 0, SPOT[i][1]]; a.yaw = 0; var d = { a: a, f: f, hp: 4, max: 4, home: SPOT[i], down: 0, wait: 0 }; a.on = function (e) { if (e.type === 'step' && e.force > 0.4) snd.step(e.force * 0.4); if (e.type === 'land') snd.land(0.5); }; dummies.push(d); }); }); }

  // ---------------------------------------------------------------- hitting things
  function near(p, reach, cone) { var best = null, bd = reach, i; for (i = 0; i < dummies.length; i++) { var d = dummies[i]; if (d.down) continue; var dx = d.a.pos[0] - p[0], dz = d.a.pos[2] - p[2], q = Math.hypot(dx, dz); if (Math.abs(d.a.pos[1] - me.pos[1]) > 1 || q > bd) continue; if (cone && Math.abs(turn(Math.atan2(dx, dz) - me.yaw)) > cone) continue; bd = q; best = { d: d, x: d.a.pos[0], z: d.a.pos[2], q: q }; } var bx = bag.x - p[0], bz = bag.z - p[2], bq = Math.hypot(bx, bz); if (bq < bd && Math.abs(me.pos[1]) < 1 && !(cone && Math.abs(turn(Math.atan2(bx, bz) - me.yaw)) > cone)) best = { bag: true, x: bag.x, z: bag.z, q: bq }; return best; }
  function strike(d, dirX, dirZ, f, big) {
    d.hp -= big ? 2 : 1; d.a.vel[0] += dirX * (1.2 + 2.6 * f); d.a.vel[1] += dirZ * (1.2 + 2.6 * f); d.a.aim = Math.atan2(-dirX, -dirZ); d.wait = 1.4; if (d.hp <= 0) { d.down = 2.4; d.a.act('ko', { now: true }); } else d.a.act('hurt', { now: true });
  }
  function tally(f) { combo = comboT > 0 ? combo + 1 : 1; comboT = 1.5; var e = $('#hud .combo'); if (!e) return; e.firstChild.nodeValue = combo > 1 ? combo + ' hits' : ''; e.lastChild.textContent = combo > 1 ? 'fastest part: ' + f.toFixed(1) + ' m/s' : ''; e.style.opacity = combo > 1 ? 1 : 0; }
  function event(e) {
    var R = me.S.R, f, p; if (!R) R = { snap: 1, impact: 1, squash: 0, gravity: 1 };
    if (e.type === 'step') { snd.step(e.force); if (e.force > 0.8) { p = me.at('toe' + e.side); st.dust(p[0], me.pos[1], p[2], 0.3 * e.force); } } else if (e.type === 'whoosh') snd.whoosh(R.snap || 1); else if (e.type === 'takeoff') { snd.jump(); if (R.squash > 0.3) snd.boing(1); st.dust(me.pos[0], me.pos[1], me.pos[2], 0.5); }
    else if (e.type === 'land') { f = m.clamp(e.force / 2.8, 0.2, 2); snd.land(f); if (f > 0.85) st.kick((f - 0.5) * 0.6); st.dust(me.pos[0], me.pos[1], me.pos[2], f); if (me.shot && me.shot.id === 'groundPound') { st.kick(0.9); dummies.forEach(function (d) { var dx = d.a.pos[0] - me.pos[0], dz = d.a.pos[2] - me.pos[2], q = Math.hypot(dx, dz); if (q < 2.4 && !d.down) strike(d, dx / (q || 1), dz / (q || 1), 1.2, true); }); } }
    else if (e.type === 'hit') {
      p = me.at(e.limb || 'handR'); f = m.clamp((e.speed || 8) / 9, 0.4, 1.7); var big = me.lastRole === 'heavy' || me.lastRole === 'kick', t = near(p, 0.85, 0) || near(me.pos, 1.25, 0.9); if (!t) return; var dx = t.x - me.pos[0], dz = t.z - me.pos[2], q = Math.hypot(dx, dz) || 1; dx /= q; dz /= q; var hold = Math.max(me.S.TL.hold || 0, 0.05); snd.hit(f); st.kick(0.25 + 0.5 * f * (big ? 1.4 : 1)); st.flash(p[0] + dx * 0.1, p[1], p[2] + dz * 0.1, 0.26 + 0.28 * f); tally(e.speed || 0);
      if (t.bag) { bag.v[0] += dx * 2.6 * f * (big ? 1.5 : 1); bag.v[1] += dz * 2.6 * f * (big ? 1.5 : 1); } else { strike(t.d, dx, dz, f * (big ? 1.4 : 0.8), big); t.d.a.freeze(hold); }
    } else if (e.type === 'release') {
      p = me.at(e.limb || 'handR'); snd.whoosh(1.3); var sp = m.clamp((e.speed || 12) * 1.25, 9, 30), tg = null, best = 0.5; targets.forEach(function (x) { var a = Math.abs(turn(Math.atan2(x.p[0] - p[0], x.p[2] - p[2]) - me.yaw)); if (a < best) { best = a; tg = x; } }); var vx = Math.sin(me.yaw) * sp, vz = Math.cos(me.yaw) * sp, vy = 1.6; if (tg) { var tx = tg.p[0] - p[0], tz = tg.p[2] - p[2], tq = Math.hypot(tx, tz), tt = tq / sp; vx = tx / tt; vz = tz / tt; vy = (tg.p[1] - p[1]) / tt + 4.905 * tt; } var b = balls.length > 7 ? balls.shift() : { s: new T.Mesh(st.over.ball.geometry, st.over.ball.material) }; b.s.castShadow = true; b.s.visible = true; b.s.scale.setScalar(1.35); b.v = [vx, vy, vz]; b.p = p.slice(); b.live = true; world.add(b.s); balls.push(b);
    }
  }
  function act(role) { if (!me) return; if (role === 'jump') me.jump(); else { if (role !== 'roll' && role !== 'throw' && role !== 'emote') { var t = near(me.pos, 2.3, 2.2); var n = role === 'light' && me.chainT > 0 && me.lastRole === role ? me.chain + 1 : 0, r = me.reach(role, n); if (t) { me.aim = Math.atan2(t.x - me.pos[0], t.z - me.pos[2]) - (r ? m.clamp(r.side, -0.7, 0.7) : 0); aimT = 0.45; lunge = { t: 0.5, to: t.bag ? t : t.d.a.pos, bag: t.bag, stop: r ? m.clamp(r.dist, 0.42, 1.6) + (t.bag ? 0.2 : 0.16) : 0.8 }; } } me.act(role); } }
  P.act = act;

  // ---------------------------------------------------------------- every frame
  P.tick = function (dt) {
    if (!on || !me) { st.look(dt, 0, 0, 0); return; } var k = slow ? 0.25 : 1, sdt = Math.min(0.05, dt) * k, ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick[0], iy = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) + stick[1], l = Math.hypot(ix, iy), V = me.speeds, sp = 0; if (l > 0.12) { if (l > 1) { ix /= l; iy /= l; l = 1; } sp = keys.ShiftLeft || keys.ShiftRight || sprint ? V.sprint : keys.KeyC ? V.walk : l < 0.55 ? V.walk : V.run; }
    var sy = Math.sin(O.yaw), cy = Math.cos(O.yaw), n = l || 1; me.go((ix * cy - iy * sy) / n * sp, (-ix * sy - iy * cy) / n * sp); if (aimT > 0) { aimT -= sdt; if (aimT <= 0) me.aim = null; }
    var t = near(me.pos, 4, 0); me.look = t ? [t.x, me.pos[1] + 1.4, t.z] : null; me.update(sdt); if (lunge) { lunge.t -= sdt; var lx = (lunge.bag ? lunge.to.x : lunge.to[0]) - me.pos[0], lz = (lunge.bag ? lunge.to.z : lunge.to[2]) - me.pos[2], lq = Math.hypot(lx, lz), go = Math.min(4.6 * sdt, lq - lunge.stop); if (go > 0 && !me.air) { me.pos[0] += lx / lq * go; me.pos[2] += lz / lq * go; } if (lunge.t <= 0) lunge = null; } var rr = 0.26 * Math.max(0.8, fig.body.L); walls(me, rr); push(me.pos, bag.x, bag.z, rr + 0.2); push(me.pos, 3.2, -2.6, rr + 0.08); me.pos[0] = m.clamp(me.pos[0], -26, 26); me.pos[2] = m.clamp(me.pos[2], -26, 26);
    dummies.forEach(function (d) { if (!d.down) push(me.pos, d.a.pos[0], d.a.pos[2], rr + 0.24); }); place(fig, me, sdt);
    dummies.forEach(function (d) {
      var a = d.a; if (d.down) { d.down -= sdt; if (d.down <= 0) { d.down = 0; d.hp = d.max; a.act('getUp', { now: true }); d.wait = 2.6; } a.go(0, 0); } else if ((d.wait -= sdt) < 0) { var hx = d.home[0] - a.pos[0], hz = d.home[1] - a.pos[2], q = Math.hypot(hx, hz); if (q > 0.35) { a.aim = null; a.go(hx / q * a.speeds.walk, hz / q * a.speeds.walk); } else { a.go(0, 0); a.aim = Math.atan2(me.pos[0] - a.pos[0], me.pos[2] - a.pos[2]); } } else a.go(0, 0);
      a.look = d.down ? null : [me.pos[0], me.pos[1] + 1.5, me.pos[2]]; a.update(sdt); walls(a, 0.26); place(d.f, a, sdt);
    });
    for (var i = 0; i < 2; i++) { bag.v[i] += (-bag.a[i] * 8.2 - bag.v[i] * 1.1) * sdt; bag.a[i] = m.clamp(bag.a[i] + bag.v[i] * sdt, -1.1, 1.1); } bag.g.rotation.set(-bag.a[1], 0, bag.a[0]);
    balls.forEach(function (b) { if (!b.live) return; var i, g = ground(b.p[0], b.p[2], b.p[1], 0.08) + 0.07; b.v[1] -= 9.81 * sdt; for (i = 0; i < 3; i++) b.p[i] += b.v[i] * sdt; if (b.p[1] < g) { b.p[1] = g; b.v[1] = Math.abs(b.v[1]) > 0.6 ? -b.v[1] * 0.52 : 0; b.v[0] *= 0.8; b.v[2] *= 0.8; if (Math.abs(b.v[1]) > 1) snd.step(0.3); } targets.forEach(function (t) { if (Math.hypot(b.p[0] - t.p[0], b.p[1] - t.p[1]) < 0.44 && Math.abs(b.p[2] - t.p[2]) < 0.09 + Math.abs(b.v[2] * sdt) && Math.abs(b.v[2]) > 2) { b.v[2] *= -0.3; b.v[0] *= 0.4; t.v += 26; score++; snd.hit(0.8); st.flash(b.p[0], b.p[1], b.p[2] + 0.1, 0.5); L.toast(score === 1 ? 'Target hit' : score + ' targets hit'); } }); dummies.forEach(function (d) { if (d.down || d === b.last) return; var dx = d.a.pos[0] - b.p[0], dz = d.a.pos[2] - b.p[2]; if (Math.hypot(dx, dz) < 0.3 && b.p[1] < d.a.pos[1] + d.f.height && Math.hypot(b.v[0], b.v[2]) > 4 && b.last !== d) { var q = Math.hypot(b.v[0], b.v[2]); strike(d, b.v[0] / q, b.v[2] / q, 0.5, false); snd.hit(0.6); st.flash(b.p[0], b.p[1], b.p[2], 0.3); b.v[0] *= -0.25; b.v[2] *= -0.25; b.last = d; } }); b.s.position.set(b.p[0], b.p[1], b.p[2]); });
    targets.forEach(function (t) { t.v += (-t.a * 60 - t.v * 4) * sdt; t.a += t.v * sdt; t.g.rotation.x = t.a * 0.3; }); if (comboT > 0 && (comboT -= dt) <= 0) { combo = 0; var e = $('#hud .combo'); if (e) e.style.opacity = 0; }
    // the camera swings round behind when you run, unless you are holding it
    if (sp > 0 && resting() && iy > -0.3) { var b = turn(me.yaw + Math.PI - O.yaw); O.yaw += b * (1 - Math.pow(0.5, dt / 1.5)) * Math.min(1, me.speed / 3); }
    camY += (me.pos[1] - camY) * (1 - Math.pow(0.5, dt / (me.air ? 0.35 : 0.12))); st.look(dt, me.pos[0], camY, me.pos[2]);
    if (me.shot && me.shot.id !== lastId) { lastId = me.shot.id; now(); }
  };
  var camY = 0, dragT = 0; $('#cv').addEventListener('pointermove', function (e) { if (e.buttons) dragT = performance.now(); }); function resting() { return performance.now() - dragT > 900; }
  function place(f, a, dt) { f.apply(a.pose, dt); f.group.position.set(a.pos[0], a.pos[1], a.pos[2]); f.group.rotation.y = a.yaw; }

  // ---------------------------------------------------------------- what is on the screen
  function hud() {
    h = L.h; var H = $('#hud'), r = roster(), shut = H.dataset.shut === '1'; H.replaceChildren(h('div', { class: 'cast' }, r.map(function (c, i) { return h('button', { class: i === cast ? 'on' : '', onclick: function (e) { e.currentTarget.blur(); enter(i); } }, [h('i', { text: String(i + 1) }), c.name]); })),
      h('div', { class: 'keys' + (shut ? ' shut' : '') }, [['W A S D', 'run'], ['C', 'hold to walk'], ['Shift', 'sprint'], ['Space', 'jump'], ['J', 'punch, tap for a combo'], ['K', 'kick'], ['L', 'big punch'], ['U', 'throw'], ['Q', 'dodge'], ['E', 'celebrate'], ['V', 'slow motion'], ['R', 'back to the start'], ['Drag', 'look around']].reduce(function (a, k) { a.push(h('kbd', { text: k[0] }), h('span', { text: k[1] })); return a; }, []).concat([h('button', { class: 'hide', text: shut ? 'Show the keys' : 'Hide', onclick: function () { H.dataset.shut = shut ? '0' : '1'; hud(); now(); } })])), h('div', { class: 'combo' }, [document.createTextNode(''), h('small', {})]), h('div', { class: 'now' }));
    now();
  }
  function now() { var e = $('#hud .now'); if (!e) return; var c = roster()[cast], id = lastId && MK.moves[lastId] ? lastId : null; if (!id) { e.replaceChildren(h('b', { text: 'Do something and it shows up here' }), h('code', { text: 'Then one press takes that move back to the sliders.' })); return; } var sl = c.mine ? L.eff(id) : MK.mix(c.style, 1); e.replaceChildren(h('b', { text: MK.moves[id].label.replace(/ \(hand keyed\)/, '') }), h('code', { text: MK.recipe.write(id, sl) }), h('button', { class: 'btn', text: 'Tune this move', onclick: tune })); }
  function tune() { if (!lastId) return; var c = roster()[cast], id = lastId; if (!c.mine) { L.cast(c); L.toast(c.name + ' is now the character you are tuning. Undo brings yours back'); } L.pick(id); }

  var KEYS = { Space: 'jump', KeyJ: 'light', KeyK: 'kick', KeyL: 'heavy', KeyU: 'throw', KeyQ: 'roll', KeyE: 'emote' };
  addEventListener('keydown', function (e) { if (!on || L.mode !== 'play' || e.ctrlKey || e.metaKey || e.altKey || $('#box').open || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return; if (/^(Arrow|Space)/.test(e.code)) e.preventDefault(); keys[e.code] = true; if (e.repeat) return; if (KEYS[e.code]) act(KEYS[e.code]); else if (e.code === 'KeyV') { slow = !slow; L.toast(slow ? 'Slow motion' : 'Full speed'); } else if (e.code === 'KeyR') P.restart(); else if (e.code === 'KeyM') $('#sound').click(); else if (e.code === 'KeyT') tune(); else if (/^Digit[1-9]$/.test(e.code) && roster()[+e.code.slice(5) - 1]) enter(+e.code.slice(5) - 1); });
  addEventListener('keyup', function (e) { keys[e.code] = false; }); addEventListener('blur', function () { keys = {}; stick = [0, 0]; });
  $('#cv').addEventListener('click', function (e) { if (on && L.mode === 'play' && !st.moved && e.pointerType !== 'touch') act('light'); });
  function touch() {
    h = L.h; var box = $('#touch'); if (box.children.length) return; var knob = h('i'), s = h('div', { class: 'stick', 'aria-label': 'Move', 'data-no-ad-refresh': true }, [knob]), id = null, move = function (e) { var r = s.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), l = Math.hypot(x, y); sprint = l > 1.25; if (l > 1) { x /= l; y /= l; } stick = [x, -y]; knob.style.transform = 'translate(' + x * 38 + 'px,' + y * 38 + 'px)'; }, end = function (e) { if (e.pointerId !== id) return; id = null; stick = [0, 0]; sprint = false; knob.style.transform = ''; };
    s.addEventListener('pointerdown', function (e) { id = e.pointerId; try { s.setPointerCapture(id); } catch (x) {} move(e); }); s.addEventListener('pointermove', function (e) { if (e.pointerId === id) move(e); }); s.addEventListener('pointerup', end); s.addEventListener('pointercancel', end);
    box.append(s, h('div', { class: 'pads', 'data-no-ad-refresh': true }, [['throw', 'Throw'], ['kick', 'Kick'], ['heavy', 'Big'], ['roll', 'Dodge'], ['jump', 'Jump'], ['light', 'Punch']].map(function (b) { return h('button', { class: b[0] === 'light' ? 'hot' : '', text: b[1], onpointerdown: function (e) { e.preventDefault(); act(b[0]); }, oncontextmenu: function (e) { e.preventDefault(); } }); })));
  }

  P.start = function (i) { on = true; keys = {}; stick = [0, 0]; slow = false; if (!world) build(); world.visible = true; lastId = null; me = null; combo = 0; O.x = O.z = 0; O.yaw = 0.5; O.pitch = 0.2; O.dist = innerWidth < innerHeight ? 7 : 5.6; camY = 0; st.goal = null; st.slide = [0, 0]; st.roll(0, 0); touch(); enter(i || 0); sparring(); };
  P.stop = function () { on = false; loading++; if (world) world.visible = false; if (fig) fig.dispose(); fig = me = P.fig = P.me = null; dummies.forEach(function (d) { d.f.dispose(); }); dummies = []; balls.forEach(function (b) { b.s.visible = false; b.live = false; }); O.x = O.z = 0; };
  // everyone back to where they began, with whoever was picked still picked
  P.restart = function (i) { var c = i === undefined ? cast : i; P.stop(); bag.a = [0, 0]; bag.v = [0, 0]; targets.forEach(function (t) { t.a = t.v = 0; }); $('#hud').replaceChildren(); P.start(c); };
  P.state = function () { return { dummies: dummies, bag: bag, balls: balls, targets: targets, solids: SOLID }; };
})();
