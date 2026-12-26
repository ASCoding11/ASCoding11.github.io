/*
 * Fire escapes and the way up to the roofs (RP.Escape). The city only draws them (js/city/fronts.js); here the ones near you become real:
 * floors, stairs and rails are solid boxes, the drop ladder over the sidewalk and the ladder to the roof can be climbed.
 *
 *   RP.Escape.list         the fire escapes near you: { x, z, X, N (along the wall, out from it), s, v (its size), Y: [floors], edge, roof, down, up }
 *   RP.Escape.grab(p)      Space at the foot (or the top) of a ladder: true when it took hold
 *   RP.Escape.step(p, dt)  the state 'ladder', called by player.js; RP.Escape.pose(p, a) puts hands and feet on the rungs
 * Where they stand is read from what the city drew (RP.Pool.near), so a change of the fronts needs no change here unless the shape of
 * the model changes: width 3.9, depth 1.05, 3.2 from floor to floor, all stairs rising the same way (J.escape in fronts.js).
 *   RP.Escape.put({ x, z, yaw, w, Y: [floors from the bottom up], v: 1 })   one that a house of your own draws (landmarks): x, z its middle on
 *                          the wall, yaw the way out of the wall, w its width. It must have the shape of J.escape at the scale w / 3.9: flights that
 *                          all rise toward its right end (+x), a hole above each, the drop ladder at the left, the roof ladder at the right
 * The boxes are marked live: guards don't plan ways or take cover on them. They do climb after you: E.follow, below.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, E = RP.Escape = { list: [] }, NEAR = 26, FAR = 40, X0 = -1.95, X1 = 1.95, D = 1.05, HOLE = 2.1, REACH = 0.36;
  var ids = null, wait = 0, seen = {}, _v = new T.Vector3(), _p = new T.Vector3();

  // ------------------------------------------------------------------ finding them
  var own = {};
  E.put = function (o) { var s = o.w / 3.9, v = o.v || 1, n = o.Y.length; own[o.x.toFixed(1) + ',' + o.z.toFixed(1)] = o.Y.map(function (y, i) { return { q: i === n - 1 ? 1 : i ? 0 : 2, x: o.x, y: y, z: o.z, yaw: o.yaw, s: s, v: v, c: o.c || 2105376, drop: o.drop, cor: o.cor }; }); };
  function scan(x, z) {
    var P = RP.Pool, k; if (!P || !P.near || !P.id) return; if (!ids) { ids = [P.id.fe0, P.id.fe1, P.id.fe2, P.id.cor0, P.id.cor1]; if (ids[0] == null) { ids = null; return; } }
    var by = {}, cor = [];
    P.near(x, z, NEAR, function (s, i) {
      var n = s.a.length / s.n, w = i * n, a = s.a, q = ids.indexOf(a[w + 7]); if (q < 0) return; if (q > 2) { cor.push(a[w], a[w + 1], a[w + 2]); return; }
      k = a[w].toFixed(1) + ',' + a[w + 2].toFixed(1); (by[k] = by[k] || []).push({ q: q, x: a[w], y: a[w + 1], z: a[w + 2], yaw: a[w + 3], s: a[w + 4], v: a[w + 5], c: a[w + 6] });
    });
    for (k in own) if (Math.hypot(own[k][0].x - x, own[k][0].z - z) < NEAR) by[k] = own[k].slice();
    for (k in by) if (!seen[k]) build(k, by[k].sort(function (a, b) { return a.y - b.y; }), cor);
    for (k in seen) { var e = seen[k]; if (Math.hypot(e.x - x, e.z - z) > FAR && !(RP.G.player && RP.G.player.lad && RP.G.player.lad.e === e)) drop(e); }
  }
  function drop(e) { W.drop(e.boxes); if (e.mesh) { RP.R.scene.remove(e.mesh); e.mesh.geometry.dispose(); e.mesh.material.dispose(); } delete seen[e.k]; E.list.splice(E.list.indexOf(e), 1); }
  // a place on it: u along the wall, o out from it
  function at(e, u, o, y, out) { out = out || new T.Vector3(); return out.set(e.x + e.X.x * u + e.N.x * o, y, e.z + e.X.z * u + e.N.z * o); }
  E.at = at;
  function build(k, l, cor) {
    var a = l[0], n = l.length; if (n < 2 || a.q !== 2 || l[n - 1].q !== 1) return;   // (cut in two by the edge of what is loaded: next time)
    var e = { k: k, x: a.x, z: a.z, yaw: a.yaw, s: a.s, v: a.v, c: a.c, X: { x: Math.cos(a.yaw), z: -Math.sin(a.yaw) }, N: { x: Math.sin(a.yaw), z: Math.cos(a.yaw) }, Y: l.map(function (f) { return f.y; }), boxes: [] }, top = e.Y[n - 1], i, j;
    at(e, 0, -0.15, 0, _v); e.edge = W.ground(_v.x, _v.z, top + 14, 0).y; at(e, 0, -1.5, 0, _v); e.roof = W.ground(_v.x, _v.z, top + 14, 0).y;
    if (e.edge < top + 1) return;                                                      // the house isn't solid yet
    var s = e.s, v = e.v, x0 = X0 * s, x1 = X1 * s, d = D * s;
    function box(u0, u1, o0, o1, y0, y1, o) {
      at(e, (u0 + u1) / 2, (o0 + o1) / 2, 0, _v); var b = Object.assign({ x: _v.x, z: _v.z, hx: (u1 - u0) / 2, hz: (o1 - o0) / 2, y0: y0, y1: y1, yaw: e.yaw, mat: 'metal', kind: 'escape', see: true, thru: true, live: true, esc: e }, o || {});
      if (b.ramp) { b.yaw = e.yaw + Math.PI / 2; b.hx = (o1 - o0) / 2; b.hz = (u1 - u0) / 2; } e.boxes.push(W.addBox(b));
    }
    for (i = 0; i < n; i++) {
      var y = e.Y[i], in0 = 0.62 * s, end = x1 - 0.55 * s, under = i ? y - e.Y[i - 1] : 1, hole = Math.min(x1 - HOLE * s, x0 + 0.45 * s + (end - x0 - 0.45 * s) * Math.max(0, under - 1.85) / under - 0.25),   // (the hole starts where a head comes up)
        fl = { see: false, thru: false };
      if (!i) box(x0, x1, 0, d, y - 0.07, y, fl); else { box(x0, x1, in0, d, y - 0.07, y, fl); box(x0, hole, 0, in0, y - 0.07, y, fl); box(end, x1, 0, in0, y - 0.07, y, fl); box(hole, end - 0.1, in0 - 0.02, in0 + 0.02, y, y + 0.9 * v); }
      box(x0, x1, d - 0.03, d + 0.03, y - 0.07, y + 0.92 * v); box(x0 - 0.03, x0 + 0.03, 0, d, y - 0.07, y + 0.92 * v); box(x1 - 0.03, x1 + 0.03, 0, d, y - 0.07, y + 0.92 * v);
      if (i < n - 1) { var a0 = x0 + 0.45 * s, h = e.Y[i + 1] - y, m = 6; for (j = 0; j < m; j++) box(a0 + (end - a0) * j / m, a0 + (end - a0) * (j + 1) / m, 0.06, in0, Math.max(y, y + h * j / m - 0.06), y + h * (j + 1) / m, { ramp: [y + h * j / m, y + h * (j + 1) / m] }); for (j = 0; j < m; j++) box(a0 + (end - a0) * j / m, a0 + (end - a0) * (j + 1) / m, in0 - 0.02, in0 + 0.02, y + h * j / m, y + h * (j + 0.5) / m + 0.85); }
    }
    // a cornice over the top floor: the ladder leads out round it
    if (a.cor > top) e.cor = a.cor;
    for (i = 0; i < cor.length; i += 3) { var dx = cor[i] - e.x, dz = cor[i + 2] - e.z; if (Math.abs(dx * e.N.x + dz * e.N.z) < 0.4 && Math.abs(dx * e.X.x + dz * e.X.z) < 3 && cor[i + 1] > top) { e.cor = cor[i + 1]; break; } }
    e.down = { e: e, u: x0 + 0.42 * s, o: d + 0.06, y0: e.Y[0] - (a.drop || 2.35 * v), y1: e.Y[0] + 0.95 * v, step: 0.31 * v, street: true };
    e.up = { e: e, u: x1 - 0.55 * s, o: 0.16 * s, y0: top, y1: top + 3.9 * v, step: 0.31 * v, roof: true };
    if (e.up.y1 < e.edge - 0.5) { e.mesh = longer(e, e.up, e.edge + 0.1); e.up.y1 = e.edge; }
    seen[k] = e; E.list.push(e);
  }
  // the drawn ladder ends below the roof: the rest of it
  function longer(e, L, y1) {
    var g = [], y, n = Math.ceil((y1 - L.y1) / L.step), i; function bar(w, h, d, x, yy) { var b = new T.BoxGeometry(w, h, d); b.translate(x, yy, 0); g.push(b); }
    [-0.2, 0.2].forEach(function (o) { bar(0.036, y1 - L.y1 + 0.1, 0.036, o * e.s, (y1 + L.y1) / 2); }); for (i = 0; i <= n; i++) { y = L.y1 + i * L.step; if (y < y1) bar(0.4 * e.s, 0.022, 0.022, 0, y); }
    var pos = [], nor = [], idx = []; g.forEach(function (b) { var o = pos.length / 3, P = b.attributes.position.array, N = b.attributes.normal.array, I = b.index.array, q; for (q = 0; q < P.length; q++) { pos.push(P[q]); nor.push(N[q]); } for (q = 0; q < I.length; q++) idx.push(I[q] + o); b.dispose(); });
    var G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); G.setIndex(idx);
    var t = function (k) { var q = Math.floor(e.c / k) % 256 / 127.5; return q * q; }, m = new T.Mesh(G, new T.MeshStandardMaterial({ roughness: 0.85, metalness: 0 })); m.material.color.setRGB(t(1), t(256), t(65536));   // the paint of the rest (P.tint)
    at(e, L.u, L.o, 0, m.position); m.rotation.y = e.yaw; RP.R.scene.add(m); return m;
  }

  // ------------------------------------------------------------------ taking hold
  function ground(e, L) { at(e, L.u, L.o + REACH, 0, _v); return W.ground(_v.x, _v.z, L.roof ? L.y0 + 0.3 : L.y0, 0).y; }
  function lowest(e, L) { return L.roof ? L.y0 : Math.max(ground(e, L), L.y0 - 1.75); }
  // where the feet end at the top: just under the rail, or low enough to grip the edge of the roof
  function highest(e, L) { return L.roof ? e.edge - 2.3 : e.Y[0] - 0.05; }
  function reach(p, foot) {   // the ladder in reach: { L, top: from above }
    var i, best = null, bd = 1.25; for (i = 0; i < E.list.length; i++) {
      var e = E.list[i]; if (Math.abs(e.x - p.pos.x) > 5 || Math.abs(e.z - p.pos.z) > 5) continue;
      for (var j = 0; j < 2; j++) {
        var L = j ? e.up : e.down, g = lowest(e, L), d; at(e, L.u, L.o + REACH, 0, _p); d = Math.hypot(_p.x - p.pos.x, _p.z - p.pos.z); if (Math.abs(p.pos.y - (L.roof ? L.y0 : ground(e, L))) < 0.6 && L.y0 - p.pos.y < 2.75 && d < bd) { bd = d; best = { L: L, top: false }; }
        at(e, L.u, L.roof ? -0.5 : L.o - 0.35, 0, _p); d = Math.hypot(_p.x - p.pos.x, _p.z - p.pos.z); if ((L.roof ? p.pos.y > e.roof - 0.3 && p.pos.y < e.edge + 0.3 : Math.abs(p.pos.y - e.Y[0]) < 0.4) && d < Math.min(bd, L.roof ? 1.25 : 0.8)) { bd = d; best = { L: L, top: true }; }
      }
    } return best;
  }
  E.reach = reach;
  function hold(p, r) {
    var L = r.L, e = L.e, y; p.cover = null; p.reload = null; p.melee = null; p.aiming = false; p.sprinting = false; p.stealth = false; p.speed = 0; p.vel.set(0, 0, 0);
    if (p.cur !== 'fists') { var c = p.cur; RP.Player.equip(p, 'fists', true); p.swimHeld = c; }
    y = r.top ? highest(e, L) - 0.15 : M.clamp(p.pos.y + 0.35, lowest(e, L), highest(e, L)); if (!r.top) y = Math.max(y, L.y0 - 1.75);
    p.lad = { e: e, L: L, y: y, from: p.pos.clone(), yaw0: p.yaw, t: 0, dur: r.top ? 0.9 : 0.35, over: r.top ? (L.roof ? e.edge : L.y1) : -1e9, w: 0, rung: 0, wait: r.top };
    RP.Player.setState(p, 'ladder'); RP.Audio.step('metal', p.pos, 1.2);
  }
  E.grab = function (p, dir) { var r = reach(p); if (!r || p.state !== 'move') return false; if (dir) { at(r.L.e, r.L.u, r.L.o, 0, _p); if ((_p.x - p.pos.x) * dir.x + (_p.z - p.pos.z) * dir.z < -0.3) return false; } hold(p, r); return true; };
  function out(e, L, y) {   // how far from the wall the body hangs: round the cornice, if there is one
    var o = L.o + REACH; if (L.roof && e.cor) o = M.lerp(o, Math.max(o, 0.8), M.smooth(M.clamp((y + 1.85 - e.cor + 0.75) / 0.7, 0, 1))); return o;
  }
  function leave(p, st) { p.lad = null; RP.Player.setState(p, st); if (st !== 'climb' && p.swimHeld) { if (p.inv[p.swimHeld]) RP.Player.equip(p, p.swimHeld); p.swimHeld = null; } }

  // ------------------------------------------------------------------ on the ladder
  E.step = function (p, dt) {
    var q = p.lad, I = RP.In; if (!q) { RP.Player.setState(p, 'move'); return; } var e = q.e, L = q.L, yaw = Math.atan2(-e.N.x, -e.N.z);
    if (q.t < 1) {   // to it: a step and a grip, or over the edge and down onto it
      q.t = Math.min(1, q.t + dt / q.dur); var k = M.smooth(q.t); at(e, L.u, out(e, L, q.y), q.y, _p);
      if (q.over > -1e8) { var up = M.smooth(Math.min(1, q.t / 0.4)), dn = M.smooth(M.clamp((q.t - 0.4) / 0.6, 0, 1)); p.pos.x = M.lerp(q.from.x, _p.x, M.smooth(M.clamp((q.t - 0.15) / 0.5, 0, 1))); p.pos.z = M.lerp(q.from.z, _p.z, M.smooth(M.clamp((q.t - 0.15) / 0.5, 0, 1))); p.pos.y = M.lerp(M.lerp(q.from.y, q.over - 0.25, up), _p.y, dn); }
      else p.pos.lerpVectors(q.from, _p, k);
      p.yaw = q.yaw0 + M.wrap(yaw - q.yaw0) * k; q.w = M.smooth(M.clamp((q.t - 0.35) / 0.65, 0, 1)); return;
    }
    if (Math.abs(p.pos.y - q.y) > 1.5 || Math.hypot(p.pos.x - e.x, p.pos.z - e.z) > 5) { p.speed = 0; leave(p, 'move'); return; }   // taken somewhere else by the story
    q.w = 1; p.yaw = yaw;
    var my = I.move.y; if (q.wait) { if (my < 0.2) q.wait = false; else my = 0; }   // still pushing toward the edge from before: that doesn't mean up again
    var fast = I.down('sprint'), v = Math.abs(my) > 0.2 ? Math.sign(my) * (my < 0 && fast ? 4.6 : fast ? 2.3 : 1.55) * Math.min(1, Math.abs(my)) : 0, lo = lowest(e, L), hi = highest(e, L);
    q.v = M.approach(q.v || 0, v, 14, dt); q.y = Math.min(hi, q.y + q.v * dt); at(e, L.u, out(e, L, q.y), q.y, p.pos); var r = Math.floor(q.y / L.step); if (r !== q.rung) { q.rung = r; if (q.v > -3 || r % 3 === 0) RP.Audio.step('metal', p.pos, q.v < -3 ? 0.9 : 0.55); }
    if (I.pressed('jump')) { p.vel.set(e.N.x * 2.4, 2, e.N.z * 2.4); p.fallStart = p.pos.y; leave(p, 'air'); p.actor.move('jump', { w: 0.6 }); return; }   // let go, away from the wall
    if (q.y <= lo + 0.01 && q.v < 0) { p.speed = 0; if (p.pos.y - ground(e, L) > 0.25) { p.vel.set(0, 0, 0); p.fallStart = p.pos.y; leave(p, 'air'); } else { leave(p, 'move'); } return; }
    if (q.y >= hi - 0.01 && q.v > 0) {
      var n = _v.set(-e.N.x, 0, -e.N.z), to; if (L.roof) { to = at(e, L.u, -0.16, e.edge); if (W.blocked(to.x, to.y, to.z, 0.2, 1.5)) return; p.lad = null; RP.Player.traverse(p, 'climb', n.clone(), to, e.edge, 0.95, null, out(e, L, q.y) - (e.cor ? 0.6 : 0)); }
      else { to = at(e, L.u, 0.5 * e.s, e.Y[0]); p.lad = null; RP.Player.traverse(p, 'vault', n.clone(), to, e.Y[0], 0.9, L.y1, REACH); }
    }
  };
  // hands and feet: each holds its rung while the body goes by, then moves up two; a hand and the other foot go together
  var LIMB = [['hand_l', 'lowerarm_l', 'upperarm_l', 0, 1, 1.62], ['hand_r', 'lowerarm_r', 'upperarm_r', 0.5, -1, 1.62], ['foot_r', 'calf_r', 'thigh_r', 0, -1, 0.1], ['foot_l', 'calf_l', 'thigh_l', 0.5, 1, 0.1]], _t = new T.Vector3(), _o = new T.Vector3();
  E.pose = function (p, a) {
    var q = p.lad, b = a.bones, i; if (!q || !b.hand_l || !RP.Chars.ikPole || q.w < 0.01) return; var e = q.e, L = q.L, st = L.step, y = (p.rpos || p.pos).y, X = e.X, N = e.N;
    for (i = 0; i < 4; i++) {
      var m = LIMB[i], hand = i < 2, u = (y + m[5] - L.y0) / (2 * st) + m[3], f = u - Math.floor(u), k = Math.floor(u) + M.smooth(M.clamp((f - 0.55) / 0.45, 0, 1)) - m[3], h = L.y0 + k * 2 * st, lift = f > 0.55 ? Math.sin((f - 0.55) / 0.45 * Math.PI) : 0, w = q.w;
      if (h < L.y0 - 0.02) { if (hand) h = L.y0; else { w *= 0; } }   // no rung so low: the feet hang free
      if (h > L.y1) h = L.y1;
      // the character's left, facing the wall, is along -X or +X: worked out from the wall's own directions
      var side = m[4] * (hand ? 0.19 : 0.1), off = L.o + (hand ? 0.05 : 0.13) + lift * 0.07; if (w < 0.01) continue;
      if (L.roof && e.cor && h > e.cor - 0.1 && hand) off = Math.max(off, 0.66);
      _t.set(e.x + X.x * (L.u - side) + N.x * off, h + (hand ? 0.02 : 0.06), e.z + X.z * (L.u - side) + N.z * off);
      b[m[2]].getWorldPosition(_o); if (hand) { _o.x += -X.x * m[4] * 0.4 + N.x * 0.25; _o.z += -X.z * m[4] * 0.4 + N.z * 0.25; _o.y -= 0.5; } else { _o.x += -X.x * m[4] * 0.35 - N.x * 0.8; _o.z += -X.z * m[4] * 0.35 - N.z * 0.8; _o.y += 0.1; }
      RP.Chars.ikPole(b[m[2]], b[m[1]], b[m[0]], _t, _o, w);
    }
  };

  // ------------------------------------------------------------------ somebody follows you up
  // A guard who knows where you went climbs after you (ai.js calls follow while g.fol is set): the ladder, the stairs, the roof ladder, then over the roofs in a
  // straight line, over low walls and small drops. Slower than you everywhere. Two at most on one escape. When you are over two roofs and well ahead, out of sight for eight seconds,
  // or down again, he turns round and climbs back to the street. The way is a list of places, not solid ground: it holds when the boxes are gone because you are far off.
  //   g.fol { e, W: the way, i: the place he is at, leg: to | up | roof | back | down, on: off the street }     g.lad: his hands are on rungs (E.pose)
  var TR = E.trail = { e: null, roofs: 0, id: null }, nextUp = 0, CLIMB = 1.15, STAIRS = 1.9, ROOF = 3.7, _q = new T.Vector3();
  function trail(p, dt) {   // which way did you go up, and how many houses are you from it
    TR.v = M.damp(TR.v || 0, Math.min(8, Math.hypot(p.pos.x - (TR.x || p.pos.x), p.pos.z - (TR.z || p.pos.z)) / dt), 6, dt); TR.x = p.pos.x; TR.z = p.pos.z;
    var e = p.lad ? p.lad.e : p.esc; if (e) { TR.e = e; TR.roofs = 0; TR.id = null; return; }
    if (!TR.e || p.state !== 'move') return; if (p.vehicle || p.pos.y < TR.e.Y[0] - 0.8) { TR.e = null; return; }
    var b = RP.City.building && RP.City.building(p.pos.x, p.pos.z), id = b ? b.k + '_' + b.b : null; if (id && TR.id && id !== TR.id) TR.roofs++; if (id) TR.id = id;
    TR.far = Math.max(TR.roofs, Math.floor(Math.hypot(p.pos.x - TR.e.x, p.pos.z - TR.e.z) / 22));
  }
  function way(e) {
    var s = e.s, n = e.Y.length, R = [], D0 = e.down, U = e.up, i; function add(u, o, y, k, L) { var v = at(e, u, o, y); R.push({ x: v.x, y: y, z: v.z, k: k, L: L }); }
    add(D0.u, D0.o + REACH, ground(e, D0), 'walk'); add(D0.u, D0.o + REACH, highest(e, D0), 'lad', D0); add(D0.u, 0.5 * s, e.Y[0], 'over');
    for (i = 0; i < n - 1; i++) { var a = e.Y[i], b = e.Y[i + 1]; add(-1.72 * s, 0.84 * s, a, 'walk'); add(-1.72 * s, 0.34 * s, a, 'walk'); add(-1.5 * s, 0.34 * s, a, 'walk'); add(1.4 * s, 0.34 * s, b, 'walk'); add(1.72 * s, 0.34 * s, b, 'walk'); add(1.72 * s, 0.84 * s, b, 'walk'); }
    add(U.u, out(e, U, U.y0), U.y0, 'walk'); add(U.u, out(e, U, highest(e, U)), highest(e, U), 'lad', U); add(U.u, -0.16, e.edge, 'over'); add(U.u, -0.95, e.roof, 'over'); return R;
  }
  function fits(g) { return g.alive && !g.ko && !g.down && !g.out && !g.fol && !g.mate && !g.asleep && !g.passive && !g.ty.stay && !g.ty.walk && !g.def.melee && !(g.blindT > 0) && g.hp > g.maxHp * 0.35 && (g.state === 'combat' || g.state === 'search') && !(g.noUp > RP.G.time); }
  function send(p) {
    var e = TR.e, now = RP.G.time, G = RP.G.guards, i, g, n = 0, best = null, bd = 26; if (!e || !p.alive || TR.far > 0 && !p.esc && !p.lad || p.pos.y < e.Y[0] - 0.3) return;
    for (i = 0; i < G.length; i++) if (G[i].alive && G[i].fol && G[i].fol.e === e) n++; if (n > 1) return;
    for (i = 0; i < G.length; i++) { g = G[i]; if (!fits(g) || Math.abs(g.pos.y - ground(e, e.down)) > 1.2) continue; var d = Math.hypot(g.pos.x - e.x, g.pos.z - e.z); if (d < bd) { bd = d; best = g; } }
    if (!best) return; nextUp = now + 5; best.fol = { e: e, W: way(e), i: 0, leg: 'to', t: 0, u: 0, seen: now, stuck: 0, halt: 0, st: 0 }; RP.AI.drop(best); best.flank = false; best.path = null; best.stuckT = 0; RP.AI.say(best, 'up', true);
  }
  // his gun in his hand again, and off the way: he was hit, or he is back in the street
  E.let = function (g) { var f = g.fol; if (!f) return; if (f.bare && g.model && g.alive) g.actor.hold(g.model); if (f.on) g.wasUp = f.e; g.fol = g.lad = null; g.bare = false; g.path = null; g.goal = g.cop ? { x: g.pos.x, z: g.pos.z } : null; g.stuckT = 0; };
  function bare(g, on) { var f = g.fol; if (g.cop) { if (on) CK.draw(g, false); return; } if (!!f.bare === on) return; f.bare = g.bare = on; if (g.model) g.actor.hold(on ? null : g.model); if (on) g.token = false; }
  function done(g) { var w = g.fol.W[0]; g.pos.set(w.x, W.ground(w.x, w.z, w.y + 0.4, 0).y, w.z); g.fol.on = false; E.let(g); g.wasUp = null; g.noUp = RP.G.time + 12; if (g.cop) { g.speed = 0; g.back = !!g.u; return; } g.state = 'search'; g.searchPt = null; g.lookedAt = false; g.looks = g.searchAll = 0; g.speed = 0; }
  function tread(g, dt, every) { var f = g.fol; if ((f.st -= dt) <= 0) { f.st = every; RP.Audio.step(f.leg === 'roof' || f.leg === 'back' ? 'stone' : 'metal', g.pos, 0.7); } }
  // one step along the way, dir 1 up, -1 down: true at its end
  function along(g, dir, dt) {
    var f = g.fol, R = f.W, j = f.i + dir; if (j < 0 || j >= R.length) return true; var a = R[f.i], b = R[j], s = dir > 0 ? b : a, len = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z), slow = g.limpT > 0 ? 0.6 : 1, u, v;
    if (s.k === 'lad') {
      bare(g, true); f.u += dt * (dir > 0 ? CLIMB : CLIMB * 1.4) * slow / len; u = Math.min(1, f.u); var y = M.lerp(a.y, b.y, u); at(f.e, s.L.u, out(f.e, s.L, y), y, g.pos); var lo_ = dir > 0 ? a : b, near = M.clamp((y - lo_.y) / 0.5, 0, 1); g.pos.x = M.lerp(lo_.x, g.pos.x, near); g.pos.z = M.lerp(lo_.z, g.pos.z, near); g.lad = g.lad || { e: f.e, L: s.L, w: 0 }; g.lad.w = Math.min(1, g.lad.w + dt * 4); g.speed = 0; g.yaw = M.approachAngle(g.yaw, Math.atan2(-f.e.N.x, -f.e.N.z), 9, dt); tread(g, dt, 0.32);
    } else if (s.k === 'over') {   // over the rail or the edge of the roof: up first, then across
      if (f.u === 0) { g.lad = null; bare(g, true); if (dir > 0 && b.y > a.y + 0.3) g.actor.move(b.y - a.y > 1.4 ? 'climb' : 'mantle', { speed: b.y - a.y > 1.4 ? 1 : 0.65 }); }
      f.u += dt / 0.95; u = Math.min(1, f.u); v = dir > 0 ? u : 1 - u; var lo = dir > 0 ? a : b, hi = dir > 0 ? b : a, rise = hi.y >= lo.y; var ky = rise ? M.smooth(M.clamp((v - 0.05) / 0.75, 0, 1)) : M.smooth(M.clamp((v - 0.4) / 0.6, 0, 1)), kh = rise ? M.smooth(M.clamp((v - 0.5) / 0.45, 0, 1)) : M.smooth(M.clamp(v / 0.6, 0, 1));
      g.pos.set(M.lerp(lo.x, hi.x, kh), M.lerp(lo.y, hi.y, ky), M.lerp(lo.z, hi.z, kh)); g.speed = 0;
    } else {
      g.lad = null; bare(g, false); v = STAIRS * slow * (dir < 0 ? 1.1 : 1); f.u += len > 0.01 ? dt * v / len : 1; u = Math.min(1, f.u); g.pos.set(M.lerp(a.x, b.x, u), M.lerp(a.y, b.y, u), M.lerp(a.z, b.z, u)); g.speed = M.approach(g.speed, v, 6, dt);
      var h = Math.hypot(b.x - a.x, b.z - a.z); if (h > 0.05) { g.moveYaw = Math.atan2(b.x - a.x, b.z - a.z); g.yaw = M.approachAngle(g.yaw, g.moveYaw, 9, dt); } tread(g, dt, 0.42);
    }
    if (f.u >= 1) { f.u = 0; f.i = j; } return false;
  }
  // over the roofs in a straight line. False: no way on here
  function roofTo(g, x, z, speed, dt) {
    var f = g.fol, dx = x - g.pos.x, dz = z - g.pos.z, d = Math.hypot(dx, dz) || 1, y = g.pos.y, h = f.hop; dx /= d; dz /= d;
    if (h) { h.t += dt / h.dur; var k = Math.min(1, h.t); g.pos.x = M.lerp(h.a.x, h.b.x, M.smooth(M.clamp((k - 0.15) / 0.75, 0, 1))); g.pos.z = M.lerp(h.a.z, h.b.z, M.smooth(M.clamp((k - 0.15) / 0.75, 0, 1))); g.pos.y = k < 0.5 ? M.lerp(h.a.y, h.top, M.smooth(k * 2)) : M.lerp(h.top, h.b.y, M.smooth(k * 2 - 1)); g.speed = 0; if (k >= 1) { f.hop = null; RP.Audio.step('stone', g.pos, 1.2); } return true; }
    if (f.turnT > 0) { f.turnT -= dt; var c = Math.cos(f.turn), s = Math.sin(f.turn), t = dx * c - dz * s; dz = dx * s + dz * c; dx = t; }   // (round something)
    var ax = g.pos.x + dx * 0.6, az = g.pos.z + dz * 0.6, hy = W.ground(ax, az, y + 2.25, 0).y, q, ly, ok = false;
    if (hy > y + 0.42 || hy < y - 0.5) {
      for (q = 0.9; q < 2.2 && !ok; q += 0.45) { var lx = g.pos.x + dx * q, lz = g.pos.z + dz * q; ly = W.ground(lx, lz, Math.max(hy, y) + 0.05, 0).y; ok = ly > y - 2.8 && !(hy > y + 0.42 && Math.abs(ly - hy) < 0.05 && q < 1.7) && !W.blocked(lx, ly + 0.05, lz, 0.25, 1.6); if (ok) { f.hop = { a: g.pos.clone(), b: new T.Vector3(lx, ly, lz), top: Math.max(hy, y) + 0.05, t: 0, dur: hy > y + 1.3 ? 1.5 : hy > y + 0.42 ? 0.9 : 0.45 + (y - ly) * 0.1 }; g.yaw = Math.atan2(dx, dz); if (hy > y + 1.3) g.actor.move('climb', { speed: 0.95 / 1.5 }); else if (hy > y + 0.42) g.actor.move('mantle', { speed: 0.6 / 0.9 }); else g.actor.move('jump', { w: 0.5 }); } }
      if (ok) return true;
    } else { RP.AI.moveBody(g, dx, dz, speed, dt, true); tread(g, dt, 0.34); if (!(g.stuckT > 0.5)) { f.stuck = Math.max(0, f.stuck - dt); return true; } g.stuckT = 0; }
    if (g.cop && hy < y - 2.8 && f.leg === 'roof' && RP.Police.level > 2 && !(f.leapT > RP.G.time)) {   // a gap you jumped: now and then one of them dares it too
      f.leapT = RP.G.time + 4; if (Math.random() < 0.35) for (q = 1.8; q < 3.4; q += 0.3) { lx = g.pos.x + dx * q; lz = g.pos.z + dz * q; ly = W.ground(lx, lz, y + 0.4, 0).y; if (ly < y - 2 || W.blocked(lx, ly + 0.05, lz, 0.28, 1.6) || W.blocked(g.pos.x + dx * q / 2, y + 0.5, g.pos.z + dz * q / 2, 0.25, 1.4)) continue; f.hop = { a: g.pos.clone(), b: new T.Vector3(lx, ly, lz), top: y + 0.55, t: 0, dur: 0.75 }; f.leaps = (f.leaps || 0) + 1; g.yaw = Math.atan2(dx, dz); g.actor.move('jump', { w: 0.9 }); return true; }
    }
    g.speed = M.approach(g.speed, 0, 14, dt); f.stuck += dt * 1.5; if (!(f.turnT > 0)) { f.turn = (f.turn > 0 ? -1 : 1) * (0.7 + Math.random() * 0.7); f.turnT = 0.7; } return false;
  }
  // ai.js: his step while g.fol is set
  E.follow = function (g, p, dt, dP, maxTok, df) {
    var f = g.fol, e = f.e, A = RP.AI, now = RP.G.time, w, up = TR.e === e && p.alive, last = f.W.length - 1; f.t += dt; g.crouch = 0; g.running = false; g.state = 'combat'; g.actor._up = 'holdRifle'; if (!g.lastSeen) g.lastSeen = p.pos.clone();
    if (g.sees || up && (p.lad || p.esc) && dP < 25) { g.lastSeen.copy(p.pos); g.lastSeenT = f.seen = now; }   // (iron stairs can be heard)
    if (f.on && dP > 60 && !A.inView(g.pos)) { done(g); return; }
    if (f.leg === 'to') {
      w = f.W[0]; if (!up || f.t > 14) { g.noUp = now + 15; E.let(g); return; } var mv = A.goTo(g, w.x, w.z, dt); if (mv.d > 0.45 && !(mv.d < 1.3 && g.stuckT > 0.5)) { A.moveBody(g, mv.dx, mv.dz, 4.4 * (g.limpT > 0 ? 0.55 : 1), dt, true); g.running = g.speed > 2.6; return; }
      w.x = g.pos.x; w.y = g.pos.y; w.z = g.pos.z; f.leg = 'up'; f.on = true; f.i = 0; f.u = 0; return;
    }
    if (f.leg === 'up') {
      if (!up && f.u === 0) { f.leg = 'down'; return; }
      // you are close, and he has a floor under him: he stops to shoot, but not for long
      if (f.i > 1 && f.W[Math.min(last, f.i + 1)].k === 'walk' && g.sees && dP < 11 && f.halt < 3) { f.halt += dt; g.speed = M.approach(g.speed, 0, 12, dt); A.faceTo(g, p.pos, dt, 9); g.actor._up = 'aimIdle'; A.turn(g, p, true, maxTok, dt, dP, df); return; }
      f.halt = Math.max(0, f.halt - dt * 0.4); if (along(g, 1, dt)) { f.leg = 'roof'; bare(g, false); f.stuck = 0; } return;
    }
    if (f.leg === 'down') { if (along(g, -1, dt)) done(g); return; }
    bare(g, false);
    if (f.leg === 'roof') {
      if (!up || TR.far >= 2 && dP > 18 || now - f.seen > 8 || f.stuck > 4) { f.leg = 'back'; f.stuck = 0; f.hop = f.hop || null; if (up) A.say(g, 'toofar', true); return; }
      if (p.lad || p.esc) { f.leg = 'back'; f.stuck = 0; return; }   // you went down again: so does he
      if (f.hop) { roofTo(g, g.lastSeen.x, g.lastSeen.z, ROOF, dt); return; }
      if (A.strike(g, p, dt)) return; if (dP < 1.6 && g.meleeCd <= 0) { g.meleeCd = 1.6; g.windup = 0.38; g.actor.move('gunWhip', { speed: 0.22 / 0.38 }); g.blow = 16; return; }
      if (g.mag <= 0 && !(g.reloadT > 0)) { g.reloadT = g.reloadT0 = (g.def.rtype === 'shell' ? 2.6 : g.def.reload) * 1.3; RP.Audio.mech('magOut', g.pos); } if (g.reloadT > 0) { g.reloadT -= dt; g.actor.reloadU = g.reloadT > 0 ? 1 - g.reloadT / g.reloadT0 : -1; if (g.reloadT <= 0) { g.mag = g.def.mag; RP.Audio.mech('magIn', g.pos); } }
      if (g.sees && dP < (TR.v > 2 ? 7 : 13)) { g.speed = M.approach(g.speed, 0, 12, dt); A.faceTo(g, p.pos, dt, 9); g.actor._up = 'aimIdle'; A.turn(g, p, true, maxTok, dt, dP, df); return; }
      if (Math.hypot(g.lastSeen.x - g.pos.x, g.lastSeen.z - g.pos.z) < 1.2) { g.speed = M.approach(g.speed, 0, 12, dt); g.yaw += dt * 1.2; return; }
      roofTo(g, g.lastSeen.x, g.lastSeen.z, ROOF * (g.limpT > 0 ? 0.55 : 1), dt); g.running = g.speed > 2.6; return;
    }
    // back the way he came
    if (g.sees && up && (TR.far < 2 || dP < 12) && !p.lad && !p.esc && dP < 25) { f.leg = 'roof'; f.stuck = 0; return; }
    w = f.W[last]; if (!f.hop && Math.hypot(w.x - g.pos.x, w.z - g.pos.z) < 0.5 && Math.abs(w.y - g.pos.y) < 0.6) { f.leg = 'down'; f.i = last; f.u = 0; w = f.W[last] = Object.assign({}, w, { x: g.pos.x, y: g.pos.y, z: g.pos.z }); return; }
    if (f.stuck > 6 && !A.inView(g.pos) && dP > 20) { done(g); return; } roofTo(g, w.x, w.z, 2, dt);
  };
  // City Patrol on foot (js/police.js, first thing in an officer's step; K: its own walk, draw, shoot, armed, say). True: his step is done.
  // The same way as a guard's. Two of them climb, three from level 3 on; the others wait at the foot of the ladder and along the house. They only shoot when they would in the street:
  // else they run up to you, and standing still next to one is an arrest up here too. Down again they go back to their car
  var CK = null, nextCop = 0, calls = 0, POST = [[0, 2.4], [5, 3], [-5, 3], [9, 3], [-9, 3]];
  function copFits(c, e) { return c.state === 'chase' && !c.fol && !c.back && !c.dazed && c.hp > 35 && !(c.noUp > RP.G.time) && Math.abs(c.pos.y - ground(e, e.down)) < 1.2; }
  function climbers(L, e) { for (var i = 0, n = 0; i < L.length; i++) if (L[i].fol && L[i].fol.e === e && L[i].fol.leg !== 'down') n++; return n; }
  function copSend(e, p, L) {
    nextCop = RP.G.time + 0.7; if (TR.far > 0 && !p.esc && !p.lad || climbers(L, e) >= (RP.Police.level > 2 ? 3 : 2)) return; var best = null, bd = 26; for (var i = 0; i < L.length; i++) if (copFits(L[i], e)) { var d = Math.hypot(L[i].pos.x - e.x, L[i].pos.z - e.z); if (d < bd) { bd = d; best = L[i]; } }
    if (!best) return; nextCop = RP.G.time + 5; best.fol = { e: e, W: way(e), i: 0, leg: 'to', t: 0, u: 0, seen: RP.G.time, stuck: 0, halt: 0, st: 0 }; best.path = null; best.stuckT = 0; best.repath = 0; if (RP.G.time > calls) { calls = RP.G.time + 25; CK.say('They’re on a fire escape. {p}. Going up.', p.pos); }
  }
  E.cop = function (c, p, dt, K) {
    CK = K; var X = RP.Police, now = RP.G.time, e = TR.e, up = !!e && p.alive && !p.vehicle && p.pos.y > e.Y[0] - 0.8, L = X.cops, f = c.fol, w; if (c.state === 'down' || c.state === 'up' || c.hold > 0 && !c.lad) return false;
    if (!f && c.wasUp) { strand(c); f = c.fol; if (f) f.leg = f.leg === 'back' && up && X.level ? 'roof' : f.leg; }
    if (!f) {
      if (!up || !X.level || !X.seen && !(X.where && now - X.where.t < 20)) { c.post = null; return false; } if (now > nextCop) { copSend(e, p, L); f = c.fol; }
      if (!f) {
        if (!copFits(c, e) && !(c.noUp > now) || c.back || c.state !== 'chase' || c.sees && K.armed() || Math.hypot(c.pos.x - e.x, c.pos.z - e.z) > 60 || c.pos.y > e.Y[0] - 1) { c.post = null; return false; }
        if (!c.post || c.post.e !== e) { var n = 0, i; for (i = 0; i < L.length; i++) if (L[i] !== c && L[i].post && L[i].post.e === e) n++; w = POST[n % POST.length]; at(e, e.down.u + w[0], w[1], 0, _q); i = W.navSnap ? W.navSnap(_q.x, _q.z, 4) : -1; c.post = { e: e, x: i < 0 ? _q.x : W.nav.x0 + i % W.nav.nx + 0.5, z: i < 0 ? _q.z : W.nav.z0 + Math.floor(i / W.nav.nx) + 0.5 }; }
        c.aim = false; if (Math.hypot(c.post.x - c.pos.x, c.post.z - c.pos.z) > 0.8) K.walk(c, c.post.x, c.post.z, 4.6, dt); else { c.speed = M.approach(c.speed, 0, 14, dt); RP.AI.faceTo(c, p.pos, dt, 6); } return true;
      }
    }
    e = f.e; up = up && TR.e === e && X.level > 0; f.t += dt; c.aim = false; c.post = null; var dx = p.pos.x - c.pos.x, dz = p.pos.z - c.pos.z, dP = Math.hypot(dx, p.pos.y - c.pos.y, dz), last = f.W.length - 1, gun = K.armed(), A = RP.AI; if (!c.lastSeen) c.lastSeen = p.pos.clone();
    if (up && (c.sees || X.seen || (p.lad || p.esc) && dP < 25)) { c.lastSeen.copy(p.pos); f.seen = now; }
    if (f.on && dP > 60 && !A.inView(c.pos)) { done(c); return true; }
    if (f.leg === 'to') {
      w = f.W[0]; if (!up || f.t > 14) { c.noUp = now + 15; E.let(c); return true; } var mv = A.goTo(c, w.x, w.z, dt); if (mv.d > 0.45 && !(mv.d < 1.3 && c.stuckT > 0.5)) { A.moveBody(c, mv.dx, mv.dz, 4.4, dt, true); c.my = c.yaw; return true; }
      w.x = c.pos.x; w.y = c.pos.y; w.z = c.pos.z; f.leg = 'up'; f.on = true; f.i = 0; f.u = 0; return true;
    }
    if (f.leg === 'up') {
      if (!up && f.u === 0) { f.leg = 'down'; return true; } if (f.i > 1 && f.W[Math.min(last, f.i + 1)].k === 'walk' && gun && c.sees && dP < 11 && f.halt < 3) { f.halt += dt; aimAt(c, p, dP, dt); return true; }
      f.halt = Math.max(0, f.halt - dt * 0.4); if (along(c, 1, dt)) { f.leg = 'roof'; c.lad = null; f.stuck = 0; f.seen = now; }   // (from the stairs you can't see the roof: up there he gets his eight seconds to look round)
      c.my = c.yaw; return true;
    }
    if (f.leg === 'down') { if (along(c, -1, dt)) done(c); c.my = c.yaw; return true; }
    c.lad = null;
    if (f.leg === 'roof') {
      if (f.hop) { roofTo(c, c.lastSeen.x, c.lastSeen.z, ROOF, dt); return true; }
      if (!up || TR.far >= 2 && dP > 18 || now - f.seen > 8 || f.stuck > 4) { f.leg = 'back'; f.stuck = 0; if (up && now > calls) { calls = now + 20; K.say('Lost them over the roofs. {p}.', c.pos); } return true; }
      if (p.lad || p.esc) { f.leg = 'back'; f.stuck = 0; return true; } if (now > calls) { calls = now + 14; K.say('They’re on the roofs. {p}.', p.pos); }
      if (gun && c.sees && dP < (TR.v > 2 ? 7 : 13)) { aimAt(c, p, dP, dt); return true; } K.draw(c, gun); w = Math.hypot(c.lastSeen.x - c.pos.x, c.lastSeen.z - c.pos.z);
      if (c.sees && dP < 1.15) { c.speed = M.approach(c.speed, 0, 14, dt); A.faceTo(c, p.pos, dt, 9); } else if (w < 0.8) { c.speed = M.approach(c.speed, 0, 12, dt); c.yaw += dt * 1.2; } else roofTo(c, c.lastSeen.x, c.lastSeen.z, ROOF, dt); c.my = c.speed > 0.3 && c.moveYaw != null ? c.moveYaw : c.yaw; return true;
    }
    if (up && c.sees && (TR.far < 2 || dP < 12) && !p.lad && !p.esc && dP < 25) { f.leg = 'roof'; f.stuck = 0; return true; } K.draw(c, false);
    w = f.W[last]; if (!f.hop && Math.hypot(w.x - c.pos.x, w.z - c.pos.z) < 0.5 && Math.abs(w.y - c.pos.y) < 0.6) { f.leg = 'down'; f.i = last; f.u = 0; f.W[last] = Object.assign({}, w, { x: c.pos.x, y: c.pos.y, z: c.pos.z }); return true; }
    if (f.stuck > 6 && !A.inView(c.pos) && dP > 20) { done(c); return true; } roofTo(c, w.x, w.z, 2, dt); c.my = c.speed > 0.3 && c.moveYaw != null ? c.moveYaw : c.yaw; return true;
  };
  function aimAt(c, p, d, dt) { c.lad = null; c.speed = M.approach(c.speed, 0, 12, dt); CK.draw(c, true); RP.AI.faceTo(c, p.pos, dt, 9); c.aim = true; if ((c.cd -= dt) < 0) CK.shoot(c, d); }
  // got up again after a fall that left him up there: down he goes
  function strand(g) {
    var e = g.wasUp, f, i, b = -1, bd = 1e9; g.wasUp = null; if (g.pos.y < e.Y[0] - 0.8) return; f = g.fol = { e: e, W: way(e), i: 0, leg: 'back', on: true, t: 0, u: 0, seen: RP.G.time, stuck: 0, halt: 0, st: 0 }; g.path = null;
    if (g.pos.y > e.edge - 2.5) return; for (i = 2; i < f.W.length - 3; i++) { var q = f.W[i], d = Math.hypot(q.x - g.pos.x, (q.y - g.pos.y) * 2, q.z - g.pos.z); if (d < bd) { bd = d; b = i; } } f.i = b; f.leg = 'down'; f.W[b] = Object.assign({}, f.W[b], { x: g.pos.x, y: g.pos.y, z: g.pos.z });
  }
  function followers(p, dt) { trail(p, dt); if (RP.G.time < nextUp) return; nextUp = RP.G.time + 0.7; var G = RP.G.guards; for (var i = 0; i < G.length; i++) if (G[i].wasUp && G[i].alive && !G[i].down && !G[i].ko && !G[i].fol) strand(G[i]); if (TR.e) send(p); }

  // ------------------------------------------------------------------ a shop's awning under a fall
  // Called by player.js while falling fast: y0 the height a step ago. The cloth takes the fall and throws you off toward the street
  E.cloth = function (p, y0) {
    var S = RP.Shops && RP.Shops.sets, k, i; for (k in S) {
      var t = S[k], a = t.signs; if (!a || Math.abs(t.x - p.pos.x) > 140 || Math.abs(t.z - p.pos.z) > 140) continue;
      for (i = 0; i < a.length; i += 20) {
        if (a[i + 7] < 1.5) continue; var dx = p.pos.x - a[i], dz = p.pos.z - a[i + 2]; if (Math.abs(dx) + Math.abs(dz) > 14) continue;
        var s = Math.sin(a[i + 3]), c = Math.cos(a[i + 3]), o = dx * s + dz * c; if (o < -0.1 || o > a[i + 6] + 0.15 || Math.abs(dx * c - dz * s) > a[i + 4] / 2 + 0.1) continue;
        var top = a[i + 1] + M.lerp(a[i + 5], 0.22, M.clamp(o / a[i + 6], 0, 1)); if (y0 < top - 0.05 || p.pos.y > top) continue;
        p.pos.y = top; p.vel.set(s * 2.6, 1.5, c * 2.6); p.fallStart = top; RP.Audio.thud(p.pos, 0.8); RP.Audio.step('cloth', p.pos, 2); RP.Cam.shake(0.25); p.actor.move('jump', { w: 0.8 }); return true;
      }
    } return false;
  };

  // ------------------------------------------------------------------ the system
  function on(p) { for (var i = 0; i < E.list.length; i++) { var e = E.list[i], dx = p.pos.x - e.x, dz = p.pos.z - e.z, o = dx * e.N.x + dz * e.N.z; if (o > -0.3 && o < D * e.s + 0.1 && Math.abs(dx * e.X.x + dz * e.X.z) < X1 * e.s + 0.1 && p.pos.y > e.Y[0] - 0.3 && p.pos.y < e.edge - 0.4) return e; } return null; }
  E.on = on;
  var ready = null;
  RP.sys.add('escape', {
    order: 19,
    init: function () { RP.City.on('drop', function () { wait = 0; }); },
    start: use,
    clear: function () { E.list.slice().forEach(drop); seen = {}; wait = 0; TR.e = null; TR.roofs = TR.far = nextUp = nextCop = calls = 0; },
    step: function (dt) {
      var p = RP.G.player; if (!p) return; if ((wait -= dt) <= 0) { wait = E.list.length ? 0.8 : 0.5; scan(p.pos.x, p.pos.z); }
      p.esc = p.state === 'move' || p.state === 'air' ? on(p) : null; p.radius = p.esc ? 0.15 : RP.TUNING.radius;   // a fire escape is as narrow as they come
      ready = p.state === 'move' && !p.vehicle ? reach(p) : null;
      followers(p, dt);
    }
  });
  function use() { RP.Use.add({ id: 'escape', r: 1.6, rank: -1, label: 'Climb', at: function () { if (!ready) return null; var p = RP.G.player; at(ready.L.e, ready.L.u, ready.top && ready.L.roof ? 0 : ready.L.o, p.pos.y, _o); return { x: _o.x, y: p.pos.y, z: _o.z }; }, when: function (p) { return ready && p.state === 'move'; }, fn: function (p) { var r = reach(p); if (r) hold(p, r); } }); }
})();
