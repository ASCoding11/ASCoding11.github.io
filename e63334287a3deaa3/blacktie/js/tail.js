/*
 * Mission 4, Forty Paces (RP.Tail): follow a courier through the town without being noticed, hear who he meets, and choose
 * what to leave with. Registered like the others (missions.js); what is its own is here:
 *
 *   the mark      a townsman with a mind of his own (c.brain, ai.js): walks ROUTE, stops, looks back, doubles back. He never fights
 *                 and can't be hurt. `tl.mark` is who is being followed: him, then (if you choose so) the Auditor on HER way out
 *   the meter     tl.meter, 0 to 1: how sure somebody is that you are following. feel() adds up why, and the biggest reason is
 *                 written under it (tl.why), so the player always knows. Full: he has noticed you (noticed()), hurries off to the next
 *                 place and hides there a while; the second time the lookouts come looking too; the third is the end
 *   losing them   seconds out of sight, on the same line. After TAKE seconds the marker shows where they were a moment ago; at LOSE
 *                 the trail is cold (tl.cold): somebody near there saw them, and says where they are; they wait at that stop until
 *                 you turn up. Costs about a minute. Over only the LOSTth time, or if nobody goes looking for COLD seconds
 *   who is who    by shape first (a hat, long trousers, a case: hat(), carry()), so that no colour has to be told from another
 *   standing in   two townspeople within arm's reach, walking pace, no gun: nobody picks you out (tl.blend)
 *   lookouts      guards with a mind of their own (g.brain) and no gun in their hands. They watch the way they face (the cone on the
 *                 small map), feed the same meter, and can be taken down from behind; seen by him or by another of them, that counts
 *                 as being noticed
 * A checkpoint also remembers `m.own`, set by `keep(m)` as a step ends: where the mark was, how often you were noticed (main.js, cpS.own).
 * Everybody and everything placed here is made in setup and gone at the next start; the shapes are made once and shared.
 */
(function () {
  'use strict';
  var BT = RP.TailBeats, T = THREE, M = RP.M, W = RP.W, G = RP.G, D2R = Math.PI / 180;
  var V = function (x, z, y) { return { x: x, z: z, y: y }; };
  var TAKE = 8, LOSE = 22, LOST = 4, COLD = 150, FULL = 3, PACE = 1.5;   // s, s, times, s; times noticed; m/s
  var CORNER = V(61.4, -32.2, 13), MEET = V(64.4, -20.6, 13);
  // where he goes: s: straight there (the path grid thinks the arch is shut); stop: seconds standing, look: 'back' the way he came, or the way he faces (radians); say: the radio, once;
  // at: a place a step of the mission begins; run: not a place to glance about
  var ROUTE = [
    { x: 15, z: 28.5 }, { x: 5, z: 25 }, { x: 4, z: 21.6 },
    { x: -7, z: 11.4, tell: 'Townsperson: The man in the straw hat? Looking in the shop window, along the seafront.', stop: 5, look: Math.PI, then: 'back', say: 'Radio: Not too close, not too far. When he turns round, stand with somebody and look at something else.' },
    { x: 0.5, z: 9 }, { x: 0.5, z: -5.6, s: true, say: 'Radio: Lookout ahead, to the right of the arch, in a peaked cap. Halcyon has given them a drawing of you. I hear it flatters.' },
    { x: -5.5, z: -13.5, at: 'fountain', tell: 'Townsperson: A hat and a case? He went under the arch and towards the fountain.', stop: 1.6, look: 'back' },
    { x: 1.2, z: -34.6, at: 'stall', tell: 'Townsperson: Him? At the fruit stall at the top of the square. He never buys.', stop: 6, look: Math.PI, then: 'back' },
    { x: -5, z: -44, at: 'street' }, { x: -5.2, z: -58, tell: 'Townsperson: He went up the main street, case and all.', stop: 1.4, look: 'back' },
    { x: -8, z: -76 }, { x: -9, z: -85, at: 'stair' }, { x: 1, z: -89 },
    { x: 5.5, z: -90, at: 'top', tell: 'Townsperson: Top of the side stair, on the right. It goes nowhere, but he took it.', stop: 2.4, look: 0.2, say: 'Radio: That stair goes nowhere. He is turning round.' },
    { x: 1, z: -89 }, { x: -5, z: -84 }, { x: -8.6, z: -77 }, { x: -6.5, z: -72, at: 'back', tell: 'Townsperson: He came back down. He is standing in the main street.', stop: 1.2, look: 'back' },
    { x: -2.8, z: -62 }, { x: 18, z: -63.4, at: 'lane', tell: 'Townsperson: He turned into the east lane, just now.', stop: 1.6, look: 'back' }, { x: 26, z: -53 }, { x: 33, z: -45.4 },
    { x: 40, z: -43, at: 'crest', tell: 'Townsperson: Up the lane, towards the cathedral terrace.', stop: 1.8, look: 'back', say: 'Radio: Behind the cathedral. Halcyon always did like a quiet word.' },
    { x: 55, z: -42, at: 'terrace', stop: 2.6, look: 'back' }, { x: 60, z: -42 }, { x: 64.2, z: -36, at: 'meet' }, { x: 64.2, z: -22 }
  ];
  // the Auditor's way out: round the cathedral, down its great stair and along the sea. The courier, when he leaves, goes the first part of it
  var HERS = [
    { x: 64.2, z: -7.6 }, { x: 53, z: -7.5, s: true }, { x: 49.5, z: -8, s: true }, { x: 33, z: -8, s: true, stop: 1.4, look: 'back', tell: 'Radio: Somebody on a balcony has her. She is on the south side of the cathedral.' }, { x: 30, z: -8, s: true }, { x: 30, z: -12, s: true }, { x: 30.4, z: -20, s: true },
    { x: 24, z: -20.4, s: true }, { x: 13.6, z: -20.4, s: true, stop: 1.8, look: 'back', tell: 'Radio: Our man at the cafe has her. At the foot of the cathedral steps.' }, { x: 24, z: -4.4 },
    { x: 26.6, z: 2, s: true }, { x: 26.8, z: 8.6, s: true, stop: 1.6, look: 'back', tell: 'Radio: The harbour has her. At the bottom of the steps, by the sea.' }, { x: 33, z: 12.2 }, { x: 36.3, z: 10.7, s: true, stop: 2.2, look: Math.PI, tell: 'Radio: She is at a blue door on the seafront, looking for her keys.' }
  ], HIS = HERS.slice(0, 7).map(function (p) { return { x: p.x, z: p.z, s: p.s }; });
  var AT = {}; ROUTE.forEach(function (p, i) { if (p.at) AT[p.at] = i; });
  // townspeople, in knots of two and three where you will want them: [x, z, how many, the way they stand (if there is a wall)]
  var CROWD = [[11, 25.4, 2], [36.8, 26.6, 2], [7.4, 15.6, 3], [-2.6, 15.4, 2], [-13, 13.2, 2], [4.6, -3.6, 2], [-9.6, -7, 3], [-10.6, -20, 3], [5.6, -22.4, 2], [-3.2, -30.4, 2],
    [-1.6, -46, 2], [-8.4, -53.6, 2], [-10.3, -76, 2, 1.57], [-9.6, -62, 2], [-12.6, -83.4, 2], [6.6, -88.7, 2], [0.8, -60.4, 2], [21.4, -61.6, 2], [30, -48.8, 2], [44, -39.6, 2], [28.4, -25, 2], [11.8, -15, 2]];
  // Halcyon's lookouts: [x, z, y or null, the two ways they look by turns]
  var LOOKOUTS = [[7.2, -4.6, null, -1.2, 2.4], [-1.4, -66.5, null, -1.2, -2.7], [-5.4, -93.4, null, -0.3, -2.2], [14.2, -58.4, null, -1.1, 1.1]];
  var SHIRTS = ['#c9d6e8', '#ead9c4', '#b9b4ae', '#8fa9bf', '#a9b79a', '#ffffff'], BODY = ['civm1', 'civf1', 'civm3', 'civf2', 'civm2', 'civf1'];
  var RED = '#8a2a2a', HAT_Y = 0.17;
  // on the quay with him: each like him but for one thing you can see the shape of, and what the radio says about it
  var ALIKE = [
    { x: 25.5, z: 30.6, yaw: 2.6, body: 'civm2', tint: RED, hat: true, no: 'Radio: Hat and trousers, but empty hands. Ours never puts his case down.' },
    { x: 33.4, z: 29.6, yaw: -2, body: 'civm3', tint: '#c9d6e8', hat: true, bag: true, no: 'Radio: Short trousers. Our man is at work.' },
    { x: 20.6, z: 26.8, yaw: 0.4, body: 'civm2', tint: '#b9c6d2', bag: true, no: 'Radio: A case, but no hat. Ours burns easily.' },
    { x: 27.6, z: 26.4, yaw: 1.2, body: 'civm1', tint: '#a9b79a', hat: true, no: 'Radio: A hat and nothing to carry. That is a holiday.' }];
  var TALK = ['Courier: One page from the ledger. One from the accounts office. The same green ink.', 'Auditor: So our leak is not a thief in a dinner suit. It is somebody with a pen.', 'Courier: There are four people in that office.',
    'Auditor: Three of them cannot add. That leaves the accountant.', 'Courier: Shall I see to it?', 'Auditor: Not today. She is doing the wages. Tomorrow.', 'Auditor: Wait here five minutes. We were never seen together.'];

  // ------------------------------------------------------------------ things: the case, and the market's stalls
  var CASE = null, HAT = null, STALL = null, MATS = {}, BLOCKS = null, _v = new T.Vector3();
  function part(g, geo, col, x, y, z, ry) { var m = new T.Mesh(geo, MATS[col] || (MATS[col] = new T.MeshLambertMaterial({ color: RP.col(col) }))); m.position.set(x, y, z); m.rotation.y = ry || 0; g.add(m); return m; }
  function one(g) { var m = RP.farMesh(g); g.children.forEach(function (c) { c.geometry.dispose(); }); return m.geometry; }   // (a group as one shape)
  function caseMesh() {
    if (!CASE) {
      var g = new T.Group(), B = T.BoxGeometry; part(g, new B(0.13, 0.32, 0.46), '#7a431c', 0, 0, 0); [-0.13, 0.13].forEach(function (z) { part(g, new B(0.14, 0.33, 0.035), '#3a1f10', 0, 0, z); part(g, new B(0.15, 0.05, 0.045), '#d8b25a', 0, 0.07, z); });
      part(g, new B(0.025, 0.02, 0.14), '#3a1f10', 0, 0.21, 0); [-0.06, 0.06].forEach(function (z) { part(g, new B(0.025, 0.05, 0.02), '#3a1f10', 0, 0.18, z); }); CASE = one(g);
    }
    var m = new T.Mesh(CASE, RP.farMat()); m.castShadow = true; m.userData.is = 'case'; return m;
  }
  // a straw hat, wide in the brim, on whoever's head it is: set level on the head bone as they stand, and it goes where the head goes
  function hat(e, k) {
    if (!HAT) { var g = new T.Group(); part(g, new T.CylinderGeometry(0.215, 0.225, 0.016, 20), '#e3c98f', 0, 0, 0); part(g, new T.CylinderGeometry(0.095, 0.112, 0.115, 16), '#e3c98f', 0, 0.06, 0); part(g, new T.CylinderGeometry(0.111, 0.115, 0.034, 16), '#2a2018', 0, 0.026, 0); HAT = one(g); }
    var a = e.actor, h = a.bones.Head; if (!h) return; a.root.updateMatrixWorld(true);
    var m = new T.Mesh(HAT, RP.farMat()); m.userData.is = 'hat'; var q = h.getWorldQuaternion(new T.Quaternion()).invert(), s = h.getWorldScale(new T.Vector3()).x; m.castShadow = true;
    var f = a._headFwd.clone(), up = new T.Vector3(0, 1, 0).applyQuaternion(q), x = up.clone().cross(f).normalize(); up.copy(f).cross(x).normalize();
    m.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(x, up, f)); m.position.copy(up).multiplyScalar((HAT_Y - (k ? 0.025 : 0)) / s).addScaledVector(f, 0.01 / s); m.scale.setScalar((k || 1) / s); h.add(m);
  }
  function stalls() {
    if (!STALL) {
      var g = new T.Group(), B = T.BoxGeometry, i, k; part(g, new B(2.5, 0.07, 1), '#9a7a55', 0, 0.86, 0); part(g, new B(2.52, 0.5, 0.03), '#efe6d2', 0, 0.62, 0.5);
      for (i = 0; i < 5; i++) part(g, new B(0.25, 0.51, 0.035), '#3f7d62', -1.13 + i * 0.565, 0.62, 0.503);
      [[-1.2, -0.46], [1.2, -0.46], [-1.2, 0.46], [1.2, 0.46]].forEach(function (p) { part(g, new B(0.05, 2.25, 0.05), '#6b4a2c', p[0], 1.12, p[1]); });
      for (i = 0; i < 8; i++) { var c = part(g, new B(0.34, 0.03, 1.5), i % 2 ? '#efe6d2' : '#3f7d62', -1.19 + i * 0.34, 2.28, 0.06); c.rotation.x = 0.16; }
      ['#e9c23a', '#d9552f', '#e08a2a', '#7fa347'].forEach(function (col, j) {
        part(g, new B(0.52, 0.16, 0.74), '#a98254', -0.9 + j * 0.6, 0.98, 0.04);
        for (i = 0; i < 3; i++) for (k = 0; k < 4; k++) part(g, new T.IcosahedronGeometry(0.09, 0), col, -1.06 + j * 0.6 + i * 0.16, 1.09 + ((i + k) % 2) * 0.03, -0.22 + k * 0.17, i + k);
      });
      STALL = one(g);
    }
    var at = [[-10.6, 18.9, Math.PI], [9.4, 11.6, 0], [-9.8, -30.6, 0.9], [-0.6, -50.4, -1.5]];
    if (!BLOCKS) BLOCKS = at.map(function (p) { var y = W.ground(p[0], p[1], W.terrainH(p[0], p[1]) + 1.4).y; return W.addBox({ x: p[0], z: p[1], y0: y, y1: y + 1.05, hx: 1.25, hz: 0.5, yaw: p[2], mat: 'wood', kind: 'market' }); });   // (made once, and off between missions)
    return BLOCKS.map(function (b) { var m = new T.Mesh(STALL, RP.farMat()); m.castShadow = true; m.userData.is = 'stall'; m.position.set(b.x, b.y0, b.z); m.rotation.y = b.yaw; b.off = false; RP.R.scene.add(m); return m; });
  }
  // the case hangs from the left hand: placed after each frame's pose, upright, along the way they face
  function carry(e, mesh, hand) {   // (the left, unless it says)
    hand = hand || 'hand_l';
    var a = e.actor, up = a.update; a.root.add(mesh);
    a.update = function (dt) { up.call(a, dt); if (mesh.parent !== a.root || !a.bones[hand]) return; a.root.worldToLocal(a.bones[hand].getWorldPosition(_v)); mesh.position.set(_v.x + 0.02, _v.y - 0.27, _v.z + 0.02); mesh.rotation.y = 0; };
  }

  // ------------------------------------------------------------------ saying it
  function radio(m, wait, text, dur) { RP.after(wait, function () { if (G.mission === m && !G.over && !m.losing) RP.emit('sub', text, dur || 5); }); }
  function once(m, key, fn) { if (m.tl.did[key]) return; m.tl.did[key] = 1; fn(); }
  function her(m) { return m.tl.mark === m.tl.aud; }

  // ------------------------------------------------------------------ who can see you
  // how plainly somebody sees you, 0 to about 1: the guards' own eyes (guards.js), for him and her as well
  var EYES = { sight: 30, fov: 96 }, WATCH = { sight: 17, fov: 84 };
  function sees(e, p) { e.ty = e.ty || EYES; return Math.abs(p.pos.y - e.pos.y) < 9 ? RP.AI.sight(e, p) : 0; }
  function yours(p, e) { return W.los(p.pos.x, p.pos.y + 1.6, p.pos.z, e.pos.x, e.pos.y + 1.5, e.pos.z) || W.los(p.pos.x, p.pos.y + 1.6, p.pos.z, e.pos.x, e.pos.y + 0.8, e.pos.z); }
  function far(a, b) { return Math.hypot(a.x - b.x, a.z - b.z, (a.y || 0) - (b.y || 0)); }

  // ------------------------------------------------------------------ walking a way with stops in it
  function start(c, way, i, pace) { c.way = way; c.i = i; c.pace = pace; c.mode = 'walk'; c.t = 0; c.glance = 9 + Math.random() * 5; c.path = null; c.speed = 0; }
  function back(c) { var a = c.way[c.i - 1], b = c.pos; return a ? Math.atan2(a.x - b.x, a.z - b.z) : c.yaw + Math.PI; }
  function face(c, yaw, dt, rate) { c.yaw = M.approachAngle(c.yaw, yaw, rate || 4.5, dt); }
  function brain(m, c, dt) {
    var tl = m.tl, q = c.way && c.way[c.i], stand = function () { c.speed = M.approach(c.speed, 0, 7, dt); };
    c.t += dt; c.looking = false;
    if (c.mode === 'wait' || !q) { stand(); if (c.turn != null) face(c, c.turn, dt); if (c.think2) c.think2(dt); return; }
    if (c.mode === 'walk' || c.mode === 'bolt') {
      var run = c.mode === 'bolt', mv, dx = q.x - c.pos.x, dz = q.z - c.pos.z, d = Math.hypot(dx, dz);
      if (q.s) mv = { dx: d ? dx / d : 0, dz: d ? dz / d : 0, d: d }; else mv = RP.AI.goTo(c, q.x, q.z, dt);
      RP.AI.moveBody(c, mv.dx, mv.dz, run ? 4.1 : c.pace * (c === tl.mark && (tl.out > 3 || c.pos.distanceTo(G.player.pos) > 30) ? 0.75 : 1), dt, true);
      if (q.s && c.stuckT > 3 && (!tl.clear || c.stuckT > 9)) { c.pos.x = q.x; c.pos.z = q.z; c.stuckT = 0; c.pos.y = W.ground(q.x, q.z, c.pos.y + 1).y; return; }   // (never to hang on a corner)
      if (mv.d < 0.75 || !q.s && c.stuckT > 3) {
        if (c === tl.mark && !run && (tl.cold && q.stop || c === tl.aud && c.i === c.way.length - 1 && tl.out > 2)) { stand(); c.stuckT = 0; if (typeof q.look === 'number') face(c, q.look, dt); return; }   // (the trail is cold: he is still here when you find him)
        c.path = null; c.goal = null; c.stuckT = 0;
        if (q.say) once(m, 'r' + c.i, function () { RP.emit('sub', q.say, 5.5); });
        if (run && c.ran > 16) { c.mode = 'hide'; c.t = 0; c.from = back(c); return; }
        if (c === tl.him && tl.ahead && c.i === AT.crest) { c.i++; return; }   // (you are in front of him: he has no reason to look back)
        if (q.stop && !run) { c.mode = 'stop'; c.t = 0; c.stop = q; c.from = back(c); return; }
        c.i++; if (c.i >= c.way.length) { c.mode = 'wait'; c.turn = null; if (c.done) c.done(); } return;
      }
      if (run) { c.ran += c.speed * dt; return; }
      // now and then, between stops, he checks behind him: stands a moment, then turns
      c.glance -= dt; if (c.glance <= 0 && mv.d > 3 && !q.s) { c.glance = 11 + Math.random() * 7; c.mode = 'stop'; c.t = 0; c.stop = { stop: 1.5, look: 'back' }; c.from = c.yaw + Math.PI; }
      return;
    }
    stand();
    if (c.mode === 'hide') {   // caught his breath in a doorway: watching the way he came, then on
      face(c, c.from, dt); c.looking = c.t > 0.8; if (c.t > 6.5) { c.mode = 'walk'; c.i = Math.min(c.i + 1, c.way.length - 1); c.path = null; } return;
    }
    // a stop: 0.9 s standing first (that is the player's warning), then he looks
    var s = c.stop, tell = 0.9, on = c.t - tell, two = s.then === 'back', first = two ? s.stop : 0;
    if (on < 0) { if (two) face(c, s.look, dt); return; }
    if (on < first) { face(c, s.look, dt); return; }
    var lk = two ? 1.9 : s.stop + 0.6;
    if (on < first + lk) { var w = s.look === 'back' || two ? c.from : s.look; face(c, w, dt); c.looking = true; return; }
    c.mode = 'walk'; c.path = null; if (s === c.way[c.i]) { c.i++; if (c.i >= c.way.length) { c.mode = 'wait'; c.turn = null; if (c.done) c.done(); } }
  }

  // ------------------------------------------------------------------ the lookouts
  function lookout(m, L) {
    var g = RP.AI.spawnGuard('sentry', { x: L[0], z: L[1], y: L[2], yaw: L[3] }), hurt = g.takeDamage;
    g.actor.hold(null); g.model = null; g.ty = Object.assign({}, g.ty, WATCH); g.lk = 0; g.lt = Math.random() * 3; g.home = { x: g.pos.x, z: g.pos.z };
    g.takeDamage = function (a, info) { hurt(a, info); if (g.alive && G.time > (g.cry || 0)) { g.cry = G.time + 3; noticed(m, 'hit'); } };
    g.brain = function (o, dt) { watchman(m, g, L, dt); }; return g;
  }
  function watchman(m, g, L, dt) {
    var p = G.player, tl = m.tl; g.state = 'idle'; g.aware = 0; g.sees = false; g.lt += dt; g.lk -= dt; g.actor._up = null;
    if (g.lk <= 0) { g.lk = 0.1; g.spy = sees(g, p); }
    if (g.hunt > 0) {   // the second time you are noticed: they walk to where you were
      g.hunt -= dt; var mv = RP.AI.goTo(g, g.to.x, g.to.z, dt); if (mv.d > 2 && !(g.stuckT > 1.5)) RP.AI.moveBody(g, mv.dx, mv.dz, 2.1, dt, true); else { g.speed = M.approach(g.speed, 0, 8, dt); g.yaw += dt * 0.9; } if (g.hunt <= 0) g.path = null; return;
    }
    if (Math.hypot(g.home.x - g.pos.x, g.home.z - g.pos.z) > 1 && !(g.stuckT > 3)) { var h = RP.AI.goTo(g, g.home.x, g.home.z, dt); RP.AI.moveBody(g, h.dx, h.dz, 1.4, dt, true); return; }
    g.speed = M.approach(g.speed, 0, 8, dt);
    if (p.noise > 10 && g.pos.distanceTo(p.pos) < 8) { g.lt = 0; g.heard = 2.2; g.hy = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z); }
    if (g.heard > 0) { g.heard -= dt; g.yaw = M.approachAngle(g.yaw, g.hy, 4, dt); return; }
    g.yaw = M.approachAngle(g.yaw, L[3 + Math.floor(g.lt / 4.2) % 2], 1.7, dt);
  }

  // ------------------------------------------------------------------ the meter
  function feel(m, dt) {
    var tl = m.tl, p = G.player, k = tl.mark, talking = m.step === 4, rise = 0, top = 0, why = '', wary = tl.w > 1 && m.step < 4 && tl.mark === tl.him, near = wary ? BT.WARY : 6, d = far(p.pos, k.pos), run = p.speed > 2.6 || !!p.vehicle, gun = !RP.Weapons.DEFS[p.cur].melee || p.aiming, she = her(m);
    function add(v, text) { rise += v; if (v > top) { top = v; why = text; } }
    thin(tl); tl.bump = Math.max(0, (tl.bump || 0) - dt); tl.noteT = Math.max(0, (tl.noteT || 0) - dt);
    if ((tl.lk -= dt) <= 0) {
      tl.lk = 0.1; tl.eyes = [];
      (m.step === 3 || m.step === 4 || m.step === 5 ? [tl.him, tl.aud] : [tl.him]).forEach(function (e) { e.spy = !e.gone && e.mode !== 'bolt' ? sees(e, p) : 0; if (e.spy) tl.eyes.push(e); });
      var n = 0; G.civilians.forEach(function (c) { if (c !== tl.him && c !== tl.aud && c.state === 'idle' && Math.abs(c.pos.y - p.pos.y) < 1.5 && Math.hypot(c.pos.x - p.pos.x, c.pos.z - p.pos.z) < 2.7) n++; });
      tl.blend = (n > 1 && !p.stealth || tl.nook) && !run && !gun && !(tl.scold > 0);
      tl.clear = yours(p, k);
    }
    // ---- in front of their eyes
    tl.eyes.forEach(function (e) {
      if (tl.blend) return; var v = 0.62 * e.spy, f = e === tl.aud, stare = Math.abs(M.wrap(Math.atan2(e.pos.x - p.pos.x, e.pos.z - p.pos.z) - RP.Cam.yaw)) < 0.5;
      if (gun) add(v * 2, 'Put the gun away'); else if (run) add(v * 1.7, 'Running turns heads');
      else if (stare) add(v, f ? 'She can see you staring' : 'He can see you staring'); else add(v * 0.55, f ? 'She can see you' : 'He can see you');
    });
    // ---- right behind them, or running up
    if (!k.gone && !tl.eyes.length && !tl.blend && k.mode !== 'bolt') {
      if (d < near && p.speed > 0.4 && !p.stealth && !tl.join) add(0.2 * (1 - (d - 1.5) / (near - 1)), she ? 'Too close behind her' : 'Too close behind him');
      if (run && d < 15) add(0.2, 'Running turns heads');
    }
    m.looks.forEach(function (g) { if (g.alive && !g.down && g.spy && !tl.blend && (!g.told || gun || run)) add((gun || run ? 0.9 : 0.42) * (tl.hot ? 1.4 : 1) * g.spy, gun ? 'Put the gun away' : 'A lookout can see you'); });
    if (G.time < tl.safe || G.time < tl.fair && !gun && !run) rise = 0;
    tl.meter = M.clamp(tl.meter + (rise > 0 ? rise : tl.blend ? -0.11 : -0.055) * dt, 0, 1);
    // ---- out of sight. Up the stair that goes nowhere he is not lost to anyone waiting at its foot: he has to come back down it
    tl.due = !she && !tl.cold && !tl.clear && k.i > AT.stair && k.i < AT.stair + 7 && Math.hypot(p.pos.x + 7, p.pos.z + 80) < 26;
    if (talking || m.step === 5 && !she || k.gone) tl.out = 0;
    else if (tl.clear && d < 55) tl.out = Math.max(0, Math.min(tl.out, 6) - dt * 8); else if (!tl.due) tl.out += dt * (d < 12 || she && k.i > 3 && k.i < 10 && p.pos.x < 34 || !she && tl.bt.cut === 0 ? 0.4 : 1);   // (slower while they are close, over the edge of the great stair, or round the corner of the garden)
    if (tl.cold) cold(m, k, dt);
    else if (tl.out > TAKE) {
      once(m, 'lost' + tl.lost, function () { RP.emit('sub', she ? 'Radio: I have lost her as well. The marker is where she was a moment ago.' : 'Radio: I have lost him as well. The marker is where he was a moment ago.', 4.5); });
      if (!tl.mk) { tl.mk = true; var h = tl.trail[0]; if (h) G.objPos = (G.objPos || new T.Vector3()).set(h[0], h[1], h[2]); }
    } else if (tl.mk && tl.out < 1) { tl.mk = false; G.objPos = null; }
    if (tl.clear && (tl.tr -= dt) <= 0) { tl.tr = 1; tl.trail.push([k.pos.x, k.pos.y, k.pos.z]); if (tl.trail.length > 5) tl.trail.shift(); }
    if (tl.out > LOSE && !tl.cold) { chill(m, k); if (m.losing) return; }
    if (tl.meter >= 1) noticed(m, tl.eyes.length ? 'saw' : 'felt');
    // ---- what is said under it
    if (m.losing && tl.w >= BT.full()) return;   // ('He knows he is followed' stays)
    var t = '', good = false;
    if (rise > 0 && top > 0.008) t = why;
    else if (tl.bump > 0 && !tl.cold) t = tl.why2;
    else if (tl.cold) t = tl.cold.asked ? (she ? 'Go to the marker: she is near it' : 'Go to the marker: he is near it') : 'The trail is cold: ask the person at the marker';
    else if (tl.noteT > 0) t = tl.note;
    else if (tl.tip) t = tl.tip;
    else if (tl.nook) { t = 'Out of sight in the doorway'; good = true; }
    else if (tl.due) t = tl.bt && tl.bt.door === 0 ? 'He is coming back: use a doorway, or stand with people' : 'He has to come back this way: wait with people';
    else if (tl.out > 3) t = she ? 'You can\'t see her' : 'You can\'t see him';
    else if (k.mode === 'bolt') t = she ? 'She is hurrying off' : 'He is hurrying off';
    else if (k.warn || talking && tl.aud.warn) t = k.warn ? 'He is about to look round' : 'She is about to look round';
    else if (talking && tl.near) { t = 'Listening'; good = true; }
    else if (talking && tl.talk) t = 'Too far away to hear';
    else if (tl.blend) { t = 'Nobody looks twice at you here'; good = true; }
    else if (k.mode === 'stop' && !k.looking) t = she ? 'She has stopped' : 'He has stopped';
    else if (wary) t = 'He is wary: stay ten metres back';
    else if (tl.w && !tl.n) t = RP.t('All calm · mistakes {n} of {m}', { n: tl.w, m: BT.full() });
    else { t = tl.n ? RP.t('All calm · noticed {n} of 3 times', { n: tl.n }) : 'Nobody has noticed you'; good = true; }
    tl.line = t; tl.good = good; tl.rise = rise > 0 && top > 0.008 || tl.bump > 0 && !tl.cold; tl.eye = tl.eyes.length || rise > 0 ? 2 : k.looking || k.mode === 'stop' || k.warn || talking && tl.aud.warn ? 1 : 0;
  }
  // somebody is sure of you. Not the end of it: he runs, hides and goes on; the second time the lookouts come; the third is
  function noticed(m, how) {
    var tl = m.tl, k = tl.mark; if (!tl || G.time < tl.safe || G.over || m.losing || m.step < 1) return;
    var lk = false; if (!tl.eyes.length) m.looks.forEach(function (g) { if (g.alive && g.spy) lk = g.told = true; });   // (a lookout has one report to make: after that only a run or a gun makes them look again)
    var slip = (how === 'saw' || how === 'felt') && BT.slip(m); if (!slip) tl.n++;   // (one slip, one price: tailbeats.js)
    m.unseen = false; tl.meter = 0.3; tl.safe = G.time + 6; RP.Audio.ui('alert'); if (m.losing) return;
    if (how === 'shot') tl.n = Math.max(tl.n, 2);
    if (tl.n >= FULL) { tl.meter = 1; tl.line = 'They are sure of you now'; tl.good = false; return RP.Run.lose('Cover blown', how === 'shot' ? 'A shot in a crowded street, and everybody knew your face. Keep the gun out of it.' : 'You were noticed three times. Stand among people when they turn round, and never run up behind them.'); }
    if (m.step === 4) { tl.hush = 6; tl.him.turn = tl.aud.turn = Math.atan2(G.player.pos.x - tl.him.pos.x, G.player.pos.z - tl.him.pos.z); radio(m, 0.2, 'Radio: They have stopped talking. Get back round the corner and give them a minute.', 4.5); }
    else if (m.step === 5 && !her(m)) { bolt(m, tl.him); radio(m, 0.2, 'Radio: He has gone, and the case with him. She has not looked round yet: follow her.', 5); }
    else {
      bolt(m, k); var h = k === tl.aud;
      radio(m, 0.2, tl.n === 1 || slip ? (lk && !h ? 'Radio: A lookout has passed the word. He will hurry now: keep him in sight, and he will settle.' : h ? 'Radio: She has felt you. Let her run, keep her in sight, and she will settle.' : 'Radio: He has felt you. Let him run, keep him in sight, and he will settle.') : 'Radio: That is twice. The lookouts are coming to see for themselves. A third time and we are done.', 5.5);
    }
    if (tl.n > 1 && !slip) m.looks.forEach(function (g) { if (g.alive && far(g.pos, G.player.pos) < 60) { g.hunt = 16; g.to = { x: G.player.pos.x, z: G.player.pos.z }; g.path = null; } });
  }
  function bolt(m, c) {
    if (c === m.tl.him && m.step === 5) { c.way = HIS; c.i = 0; c.done = function () { hide(c); }; if (!m.tl.has) { m.tl.bag.parent.remove(m.tl.bag); c.actor.root.add(m.tl.bag); RP.Run.interact = null; m.tl.took = true; } follow(m); }
    var q = c.way && c.way[c.i], p = G.player.pos, a = q ? Math.atan2(q.x - c.pos.x, q.z - c.pos.z) : 0, b = Math.atan2(p.x - c.pos.x, p.z - c.pos.z);
    c.mode = 'bolt'; c.ran = 0; c.path = null; c.t = 0;
    if (q && m.step < 5 && Math.hypot(p.x - c.pos.x, p.z - c.pos.z) < 26 && Math.abs(M.wrap(a - b)) < 0.8) { c.mode = 'hide'; c.t = -3; c.from = b + Math.PI; m.tl.safe = G.time + 13; }   // (you are standing in his way: he turns his back and waits for you to be gone)
  }
  function hide(c) { c.gone = true; c.mode = 'wait'; c.way = null; c.actor.root.visible = false; c.alive = false; var i = G.civilians.indexOf(c); if (i >= 0) G.civilians.splice(i, 1); }
  // the trail is cold: whoever stands nearest to where he was last seen saw him pass. Ask, and go where they say
  function chill(m, k) {
    var tl = m.tl, at = tl.trail[tl.trail.length - 1] || [k.pos.x, k.pos.y, k.pos.z], she = her(m), w = null, wd = 34, i = k.i; tl.lost++;
    if (tl.lost >= LOST) return gone(m, 'He slipped away too often. Close up when he turns a corner, and hang back when he stops.', 'She slipped away once too often. Close up when she turns a corner, and hang back when she stops.');
    while (i < k.way.length - 1 && !k.way[i].tell) i++;
    tl.cold = { t: 0, to: k.way[i], asked: false };
    if (!she) G.civilians.forEach(function (c) { if (!c.talk || c === tl.him || c.state !== 'idle') return; var d = Math.hypot(c.pos.x - at[0], c.pos.z - at[2], (c.pos.y - at[1]) * 3); if (d < wd) { wd = d; w = c; } });
    if (!w || tl.list && !she) { tl.cold.w = null; return told(m); }   // (with his list in your pocket there is nobody to ask)
    tl.cold.w = w; G.objPos = new T.Vector3().copy(w.pos); RP.HUD.objective('Pick up the trail', 'Somebody saw where he went. Ask the person at the marker.'); RP.emit('sub', 'Radio: A man in that hat gets noticed. Ask somebody which way he went.', 4.5);
    RP.Run.interactable('Ask about the man in the hat', w.pos, 2.6, function () { if (tl.cold) told(m); });
  }
  function told(m) { var tl = m.tl, q = tl.cold.to; tl.cold.asked = true; RP.emit('sub', q.tell || 'Radio: Behind the cathedral. Go by the terrace.', 5.5, true); G.objPos = new T.Vector3(q.x, W.ground(q.x, q.z, (q.y || W.terrainH(q.x, q.z)) + 1.4).y, q.z); if (!her(m)) RP.HUD.objective('Pick up the trail', 'He is standing near the marker. Do not run into him.'); }
  function cold(m, k, dt) {
    var tl = m.tl; tl.cold.t += dt;
    if (tl.out < 1) { tl.cold = null; tl.mk = false; G.objPos = null; RP.Run.interact = null; if (her(m)) return; var s = m.def.steps[m.step]; RP.HUD.objective(s.text, s.sub); RP.emit('sub', 'Radio: There he is. Now, as you were.', 3); return; }
    if (tl.cold.t > COLD) gone(m, 'Nobody went after him. If you lose him, ask the person at the marker which way he went.', 'Nobody went after her. If you lose her, go to the marker.');
  }
  function gone(m, his, hers) {
    var tl = m.tl; if (m.step === 5 && !tl.took && !tl.has) {   // she got away, but the case is still there
      tl.mark = tl.him; tl.out = 0; tl.cold = null; tl.gone = true; RP.emit('sub', 'Radio: She is gone. The case is still by the cathedral, if you are quick.', 5); G.objPos = null; return; }
    RP.Run.lose(her(m) ? 'You lost her' : 'You lost him', her(m) ? hers : his);
  }

  // ------------------------------------------------------------------ the quay: which one is he?
  function pick(m) {
    var p = G.player, f = RP.Cam.yaw, best = null, bs = 0.17;
    G.civilians.forEach(function (c) { var dx = c.pos.x - p.pos.x, dz = c.pos.z - p.pos.z, d = Math.hypot(dx, dz); if (d > 17 || d < 0.5 || c === m.tl.aud) return; var a = Math.abs(M.wrap(Math.atan2(dx, dz) - f + 0.02)); if (a < bs + 0.5 / d * 0.6 && a - 0.3 / d < bs && W.los(p.pos.x, p.pos.y + 1.6, p.pos.z, c.pos.x, c.pos.y + 1.2, c.pos.z)) { bs = a; best = c; } });
    m.tl.eyed = best; if (!best || G.time < m.tl.safe) { RP.Run.interact = null; return; }
    RP.Run.interact = { label: 'That is him', p: best.pos, r: 99, fn: function () { point(m, best); } };
  }
  function point(m, c) {
    var tl = m.tl; if (c === tl.him) { if (!tl.wrong && RP.Goals) RP.Goals.earn('eye'); found(m); return; }
    tl.wrong++; tl.safe = G.time + 1.5; RP.Audio.ui('tick'); RP.emit('sub', c.no || 'Radio: No. That is somebody\'s uncle. Look for the hat, the long trousers and the case.', 4);
  }
  function found(m) { m.tl.found = true; RP.Run.interact = null; }

  // ------------------------------------------------------------------ the meeting
  function talk(m, dt) {
    var tl = m.tl, p = G.player, a = tl.him, b = tl.aud, d = far(p.pos, MEET); tl.near = false;
    if (a.mode !== 'wait' || far(a.pos, MEET) > 4) return false;
    if (!tl.talk) { tl.talk = true; tl.wait = 0; tl.line0 = 1.2; }
    tl.wait += dt; tl.hush = Math.max(0, (tl.hush || 0) - dt);
    // they face each other; every so often one of them looks up and down the passage
    tl.look -= dt; if (tl.hush <= 0) {
      if (tl.look <= 0) { tl.look = 9 + Math.random() * 3; tl.who = tl.who === a ? b : a; tl.lookT = 2.9; tl.lookN = !tl.lookN; }
      tl.lookT -= dt; [a, b].forEach(function (e) { var o = e === a ? b : a, on = tl.who === e && tl.lookT > 0; e.turn = on && tl.lookT < 2 ? (tl.lookN ? Math.PI : 0) : Math.atan2(o.pos.x - e.pos.x, o.pos.z - e.pos.z); e.looking = on && tl.lookT < 2; e.warn = on && tl.lookT >= 2; });
    }
    if (tl.wait > 110) { RP.Run.lose('The meeting is over', 'You were not near enough to hear it. The corner of the cathedral is close, and out of their sight.'); return false; }
    if (tl.hush > 0 || d > 12.6) { return false; }
    tl.near = true; tl.line0 -= dt; if (tl.line0 > 0) return false;
    if (tl.said >= TALK.length) return true;
    RP.emit('sub', TALK[tl.said], 4.3, true); tl.said++; tl.line0 = tl.said === TALK.length ? 3.6 : 4; RP.HUD.objective(m.def.steps[4].text, RP.t('{n} of {m} heard', { n: tl.said, m: TALK.length }));
    return false;
  }
  // ------------------------------------------------------------------ the end: his case, or her door
  function part2(m) {   // (also on a retry from here)
    var tl = m.tl, a = tl.him, b = tl.aud; if (tl.ending) return; tl.ending = true; tl.talk = true; tl.meter = Math.min(tl.meter, 0.3);
    start(b, HERS, 0, 1.4); b.glance = 12; b.done = function () { tl.enter = 0; b.brain = function () {}; };
    a.mode = 'wait'; a.way = null; a.turn = Math.PI / 2; tl.left = 75; tl.back = 7.5;
    // he puts it down behind him and stands before the sailors' shrine (court.js); every so often he looks round, the way you came. She went the other way
    tl.bag.parent.remove(tl.bag); RP.R.scene.add(tl.bag); tl.bag.position.set(a.pos.x - 1.05, a.pos.y + 0.16, a.pos.z - 0.2); tl.bag.rotation.set(0, 1.2, 0);
    a.think2 = function (dt) {
      tl.back -= dt; tl.left -= dt; a.warn = tl.back < 1.1 && tl.back > 0; a.looking = false;
      if (tl.back < 0) { a.turn = Math.PI; a.looking = true; if (tl.has && Math.abs(M.wrap(a.yaw - a.turn)) < 0.3) once(m, 'miss', function () { RP.emit('sub', 'Courier: The case. Where is the case?', 3); RP.after(0.8, function () { if (G.mission === m) bolt(m, a); }); }); if (tl.back < -2.2) { a.turn = Math.PI / 2; tl.back = 7 + Math.random() * 2.5; } }
      if (tl.left < 0 && !tl.has && !tl.took) { tl.took = true; RP.Run.interact = null; tl.bag.parent.remove(tl.bag); a.actor.root.add(tl.bag); a.think2 = null; start(a, HIS, 0, 1.5); a.done = function () { hide(a); }; RP.emit('sub', 'Radio: He has picked the case up and gone. She is all we have now.', 4.5); follow(m); }
    };
    G.objPos = tl.bag.position.clone(); RP.Run.interactable('Take the case', tl.bag.position, 1.7, function () { take(m); });
  }
  function take(m) {
    var tl = m.tl, p = G.player; tl.has = true; m.end = 'case'; tl.mark = tl.him; tl.out = 0; tl.bag.parent.remove(tl.bag); carry(p, tl.bag); RP.Audio.ui('ok'); G.objPos = null;
    RP.HUD.objective('Walk away with the case', 'Round the corner and out of his sight.'); if (tl.him.think2) tl.back = Math.max(tl.back, 3.5);
  }
  function follow(m) { var tl = m.tl; if (her(m) || tl.has || tl.aud.gone && !tl.door) return; tl.mark = tl.aud; tl.out = 0; tl.trail = []; tl.mk = false; G.objPos = null; m.end = 'door'; if (!tl.gone) RP.HUD.objective('Follow the woman in the wide hat', 'She will look round. Do as you did with him.'); }
  function ending(m, dt) {
    var tl = m.tl, p = G.player;
    if (tl.bye != null) { if (tl.door) { tl.enter += dt; BT.door(m, tl.aud, tl.enter, dt); } tl.bye -= dt; return tl.bye <= 0; }
    if (tl.has) {
      if (far(p.pos, tl.him.pos) > 13 || far(p.pos, tl.him.pos) > 8 && !yours(p, tl.him)) { tl.bye = 7.2; RP.emit('sub', 'Radio: No page, no proof. That buys our accountant a day.', 3.6); radio(m, 3.6, 'Radio: Six years she has kept their books, and ours. We are getting her out of town.', 4.2); }
      return false;
    }
    if (!her(m) && !tl.gone && !tl.aud.gone && (far(p.pos, tl.him.pos) > 17 || far(p.pos, tl.aud.pos) < 20 && p.pos.z > tl.him.pos.z + 3)) follow(m);
    if (tl.enter != null && !tl.door) { tl.enter += dt; var into = BT.door(m, tl.aud, tl.enter, dt); if (into === 'in') { hide(tl.aud); tl.door = true; } }
    if (tl.door) {
      { tl.bye = 7.6; RP.emit('sub', 'Radio: The blue door. So that is where our accountant does her sums. Six years, and she never said.', 4); radio(m, 4, 'Radio: Learn the street. Next time you come out of that door, she is with you.', 4.2); }
    }
    if (tl.gone && tl.took) RP.Run.lose('You lost them both', 'She went down to the sea and he took the case with him. Choose one, and stay with it.');
    return false;
  }

  // ------------------------------------------------------------------ the mission
  var TU = RP.TUNING, JOG = null;
  function keep(m) { var c = m.tl.him; return { i: c.i || 0, x: +c.pos.x.toFixed(2), y: +c.pos.y.toFixed(2), z: +c.pos.z.toFixed(2), n: m.tl.n, wrong: m.tl.wrong, lost: m.tl.lost, w: m.tl.w, b: BT.keep(m) }; }
  function good(k) { return k && typeof k === 'object' && ['i', 'x', 'y', 'z', 'n', 'wrong', 'lost'].every(function (f) { return typeof k[f] === 'number' && isFinite(k[f]); }) && k.i >= 0 && k.i <= ROUTE.length ? k : null; }   // (ROUTE.length: he is standing at the meeting)
  function folk(at, look, o) { var c = RP.AI.spawnCiv(at, Object.assign({ kind: 'guest', wander: 0 }, look, o)); c.body = look.body; return c; }
  // a town full of people is a lot to draw, most of them behind houses: those right across it are not there
  function thin(tl) { var p = G.player.pos; tl.extras.forEach(function (c) { c.away = far(c.pos, p) > 58; }); }
  function setup(m) {
    if (!JOG) JOG = [TU.jog, TU.sprint, TU.stealthJog]; TU.jog = 2.05; TU.sprint = 4.3; TU.stealthJog = 1.35;   // (in a crowd you walk, and a sprint is a run: until clear)
    var S = m.step, k = good(m.own), i, n, c, from = [0, 0, AT.street, AT.stair, AT.meet, ROUTE.length - 1][S] || 0, at = S ? k && k.i >= from - 1 && k || { i: from, x: ROUTE[from].x, z: ROUTE[from].z, y: null } : { i: 0, x: 16, z: 29.2, y: null };
    var tl = m.tl = { did: {}, meter: 0, out: 0, n: k ? Math.min(1, k.n) : 0, wrong: k ? k.wrong : 0, safe: S ? 3 + G.time : 0, lk: 0, extras: [], eyes: [], trail: [], tr: 0, mk: false, lost: k ? Math.min(1, k.lost) : 0, cold: null, look: 7, said: 0, line: '', stalls: stalls() };
    var him = tl.him = tl.mark = folk({ x: at.x, z: at.z, y: at.y == null ? undefined : at.y, yaw: S ? 0 : -2.2 }, { body: 'civm2', tint: RED });
    var aud = tl.aud = folk({ x: 65, z: -19.4, y: 13, yaw: Math.PI }, { body: 'civf3', tint: '#ffffff' });
    [him, aud].forEach(function (e) { e.scare = function () {}; e.takeDamage = function () { noticed(m, 'hit'); }; e.brain = function (o, dt) { brain(m, e, dt); }; e.mode = 'wait'; });
    hat(him); hat(aud, 1.35); tl.bag = caseMesh(); carry(him, tl.bag); if (S) { start(him, ROUTE, at.i, PACE); him.t = 0; him.done = function () { him.turn = null; }; if (S > 4) { him.i = ROUTE.length; him.mode = 'wait'; him.way = null; } }
    ALIKE.forEach(function (a) { c = folk({ x: a.x, z: a.z, yaw: a.yaw }, { body: a.body, tint: a.tint }); c.no = a.no; if (a.bag) carry(c, caseMesh()); if (a.hat) hat(c); tl.extras.push(c); });
    CROWD.forEach(function (q, j) { for (n = 0; n < q[2]; n++) { var w = n / q[2] * 6.283 + (q[3] || j * 1.7); c = folk({ x: q[0] + Math.cos(w) * 0.75, z: q[1] + Math.sin(w) * 0.75, yaw: Math.atan2(-Math.cos(w), -Math.sin(w)) }, { body: BODY[(j * 2 + n) % 6], tint: SHIRTS[(j + n * 2) % 6] }, { talk: true }); tl.extras.push(c); } });
    thin(tl);
    m.looks = LOOKOUTS.map(function (l, q) { return lookout(m, l); });
    BT.setup(m, { AT: AT, RED: RED, folk: folk, brain: brain, start: start, hat: hat, carry: carry, caseMesh: caseMesh, lookout: lookout, bolt: bolt }, S, k);
    m.unseen = true; m.own = keep(m);
    if (S && !RP.Run.cpPos) { var q = [0, [28, 31], [2, -20], [-4, -68], [50, -42.6], [61.4, -32.2]][S], P = G.player; P.pos.set(q[0], W.ground(q[0], q[1], W.terrainH(q[0], q[1]) + 1.4).y, q[1]); P.yaw = Math.PI; RP.Cam.reset(P); }   // (a step asked for by name, no checkpoint behind it: ?test)
  }
  function on(m, dt, id) {   // following him: over once he has got to `id` with you still behind him
    BT.step(m, dt); feel(m, dt); if (m.losing) return false; return !m.losing && !m.tl.cold && m.tl.him.i >= AT[id] && m.tl.out < 3 && m.tl.him.mode !== 'bolt';
  }
  var DEF = {
    id: 'tail', num: 4, title: 'Forty Paces', where: 'Amalfi · market day', ghost: true,
    blurb: 'The ledger pays the same courier every market day. Pick him out on the quay, follow him through the town without being noticed, and hear who he meets and why. It is a stroll in the sun, as long as nobody turns round.',
    tips: ['Tip: when he stops, he is about to look back. Stand between two people and look away.', 'Tip: about twenty metres is right in a square. In an alley, wait at the corner.', 'Tip: a lookout sees only the way he faces. The small map shows which way that is.'],
    atmos: 'market', start: { x: 33.6, z: 47, y: 2.2, yaw: Math.PI }, alert: false, reinforce: false,
    loadout: { corsa: 30, _start: 'fists' },
    setup: setup, clearView: function (m) { return m.step > 0 && !G.over; },   // (camera.js: an upright phone sees past your shoulder)
    clear: function () { if (JOG) { TU.jog = JOG[0]; TU.sprint = JOG[1]; TU.stealthJog = JOG[2]; JOG = null; } var m = G.mission, tl = m && m.tl; if (!tl) return; BT.clear(tl); tl.stalls.forEach(function (o) { RP.R.scene.remove(o); }); if (tl.bag.parent) tl.bag.parent.remove(tl.bag); if (BLOCKS) BLOCKS.forEach(function (b) { b.off = true; }); RP.HUD.tail = null; },
    steps: [
      { text: 'Pick out the courier', sub: { keys: 'Straw hat, long trousers, square case in his hand: all three. Look at a man and press E when you are sure.', pad: 'Straw hat, long trousers, square case in his hand: all three. Look at a man and press Y when you are sure.', touch: 'Straw hat, long trousers, square case in his hand: all three. Look at a man and tap the button when you are sure.' }, at: null,
        enter: function (m) { if (m.step) return; radio(m, 1.2, 'Radio: Welcome back to dry land. Our courier is on the quay: straw hat, long trousers, square case in his hand.', 6); radio(m, 7.5, 'Radio: Plenty of men have two of those. Only one has all three. The shirt is dark red, if that helps.', 4.5); },
        check: function (m, dt) {
          var tl = m.tl; if (tl.found) return true; thin(tl); pick(m); tl.t0 = (tl.t0 || 0) + dt;
          if (tl.t0 > 45) once(m, 'h1', function () { RP.emit('sub', 'Radio: Hat first. Then the hands. Then the trousers.', 4); });
          if (tl.t0 > 80) once(m, 'h2', function () { RP.emit('sub', 'Radio: Try the west end of the quay. The marker is close to him.', 4.5); G.objPos = new T.Vector3(tl.him.pos.x - 2, tl.him.pos.y, tl.him.pos.z - 1); });
          if (tl.t0 > 140) { tl.wrong++; RP.emit('sub', 'Radio: He is leaving. The man walking off now: that is him.', 5); found(m); }
          return false;
        } },
      { text: 'Follow him without being noticed', sub: { keys: 'Keep about twenty metres back, and walk. When he turns round, stand with people. Tap W twice only if you must run.', pad: 'Keep about twenty metres back, and walk. When he turns round, stand with people. Click the left stick only if you must run.', touch: 'Keep about twenty metres back, and walk. When he turns round, stand with people. Push past the ring only if you must run.' }, at: null, checkpoint: true,
        enter: function (m) { m.tl.found = true; RP.Run.interact = null; if (m.step !== 1) return; if (m.tl.him.mode === 'wait' && !m.tl.him.way) { start(m.tl.him, ROUTE, 0, PACE); m.tl.him.done = function () { m.tl.him.turn = null; }; } if (m.tl.wrong < 9 && !m.from) radio(m, 0.8, 'Radio: That is him. Hang back, and walk: you live here.', 4); },
        check: function (m, dt) { return on(m, dt, 'street'); } },
      { text: 'Follow him up the main street', sub: { keys: 'Lookouts here. Go round behind them, or sneak up (C) and take one down where he can\'t see it.', pad: 'Lookouts here. Go round behind them, or sneak up (click the right stick) and take one down where he can\'t see it.', touch: 'Lookouts here. Go round behind them, or tap Sneak, come up behind one and take him down where the courier can\'t see it.' }, at: null, checkpoint: true,
        check: function (m, dt) { return on(m, dt, 'stair'); } },
      { text: 'Stay with him', sub: 'He is trying to shake you off. If he comes back towards you, stand with people and let him pass.', at: null, checkpoint: true,
        check: function (m, dt) { return on(m, dt, 'meet'); } },
      { text: 'Get close enough to hear them', sub: 'Listen from the corner of the cathedral, out of their sight.', at: CORNER, checkpoint: true,
        check: function (m, dt) { feel(m, dt); return !m.losing && talk(m, dt); } },
      { text: 'Take the case, or follow the woman', sub: { keys: 'The case is at his heels: sneak up (C) while he looks at the shrine. Or sneak past him, and follow the woman in the wide hat.', pad: 'The case is at his heels: sneak up (click the right stick) while he looks at the shrine. Or sneak past him, and follow the woman in the wide hat.', touch: 'The case is at his heels: tap Sneak and take it while he looks at the shrine. Or sneak past him, and follow the woman in the wide hat.' }, at: null, checkpoint: true,
        enter: function (m) { if (m.step !== 5) return; part2(m); radio(m, 0.6, 'Radio: That accountant is ours. The case is their proof. The woman is going to the office, and we have never found it.', 5); radio(m, 5.8, 'Radio: One or the other. You have only two feet.', 3.5); },
        check: function (m, dt) { if (m.tl.bye == null) feel(m, dt); return !m.losing && ending(m, dt); } }
    ],
    rate: function (m) { return [['Shadow (never noticed)', m.unseen], ['You left with', m.end === 'case' ? 'The case' : 'Her address'], ['Time', RP.Run.time()]]; }
  };
  DEF.steps.forEach(function (s) { var c = s.check; s.check = function (m, dt) { var over = c(m, dt); if (over) m.own = keep(m); return over; }; });   // (what the next checkpoint keeps)
  RP.missions.register(DEF);
  var O = RP.missions.order; O.splice(O.indexOf('free'), 0, O.pop());   // (before free roam, after the three)

  // ------------------------------------------------------------------ what the town hears and sees
  function mine() { var m = G.mission; return m && m.id === 'tail' && m.tl && !G.over ? m : null; }
  RP.on('shot', function () { var m = mine(); if (m) noticed(m, 'shot'); });
  RP.on('guardDown', function (g) {
    var m = mine(); if (!m || m.looks.indexOf(g) < 0 && g !== m.tl.shade) return; var tl = m.tl, seen = [tl.him, tl.aud].concat(m.looks).some(function (e) { return e !== g && e.alive && !e.gone && far(e.pos, g.pos) < 17 && (far(e.pos, g.pos) < 4 || Math.abs(M.wrap(Math.atan2(g.pos.x - e.pos.x, g.pos.z - e.pos.z) - e.yaw)) < 0.9 && W.los(e.pos.x, e.pos.y + 1.6, e.pos.z, g.pos.x, g.pos.y + 1.2, g.pos.z)); });
    if (seen) return noticed(m, 'fall'); if (BT.down(m, g)) { RP.emit('callout', 'Nobody saw that'); return; }
    m.downs = m.looks.filter(function (o) { return !o.alive; }).length; RP.emit('callout', 'Nobody saw that');
    if (m.downs >= 3 && m.unseen && m.step < 5 && RP.Goals) RP.Goals.earn('sweep');
  });
  RP.Tail = { ROUTE: ROUTE, HERS: HERS, CROWD: CROWD, AT: AT, CORNER: CORNER, hat: hat, carry: carry, caseMesh: caseMesh, feel: feel, chill: function (m) { chill(m, m.tl.mark); } };
})();
