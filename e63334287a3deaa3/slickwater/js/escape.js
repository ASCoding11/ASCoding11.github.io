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
 * The boxes are marked live: guards don't plan ways or take cover on them.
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
    clear: function () { E.list.slice().forEach(drop); seen = {}; wait = 0; },
    step: function (dt) {
      var p = RP.G.player; if (!p) return; if ((wait -= dt) <= 0) { wait = E.list.length ? 0.8 : 0.5; scan(p.pos.x, p.pos.z); }
      p.esc = p.state === 'move' || p.state === 'air' ? on(p) : null; p.radius = p.esc ? 0.15 : RP.TUNING.radius;   // a fire escape is as narrow as they come
      ready = p.state === 'move' && !p.vehicle ? reach(p) : null;
    }
  });
  function use() { RP.Use.add({ id: 'escape', r: 1.6, rank: -1, label: 'Climb', at: function () { if (!ready) return null; var p = RP.G.player; at(ready.L.e, ready.L.u, ready.top && ready.L.roof ? 0 : ready.L.o, p.pos.y, _o); return { x: _o.x, y: p.pos.y, z: _o.z }; }, when: function (p) { return ready && p.state === 'move'; }, fn: function (p) { var r = reach(p); if (r) hold(p, r); } }); }
})();
