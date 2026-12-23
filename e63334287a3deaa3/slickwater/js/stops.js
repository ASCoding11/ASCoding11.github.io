/*
 * Buses at their stops (RP.Stops). A bus of the traffic (js/traffic.js) that runs in the lane by the kerb pulls in at the shelter ahead (prop 6 of
 * the city's tiles), lets itself down on the kerb side, opens both doors, lets a few people out behind and in in front, and goes on.
 * It uses the traffic's own chore, the one a hailed cab has: c.task = { p: piece of way, s: metres along it, lat: metres to the right, t: seconds, then }.
 *
 *   RP.Stops.at          the buses standing at a stop: [{ c: record, v, x, z: the shelter, t: seconds since it stood still, open: 0 to 1, on, out }]
 *   RP.Stops.served      how many stops have been made
 *   event 'bus' { do: 'doors' | 'shut' | 'off', v, pos }    the doors open, close; it pulls away (for the sounds)
 * Those who wait are RP.Idlers' (kind 'bus', js/idlers.js, on the bench) and RP.Spots' (js/spots.js, on their feet): they get in. Nobody else is taken off the street.
 * A bus at its stop has v.props = true: coming in so close it would knock the shelter's panes out (js/city/props.js).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, X = RP.Stops = { at: [], served: 0, boarded: 0 }, STAY = 13, SHUT = 2.2, DOORS = [[4.72, 0.96], [-0.85, 1.36]], SIDE = -1.283, FOOT = 0.42, HIGH = 1.98, pool = [], tick = 0;

  // the shelters round a place: fn(x, z)
  function shelters(x, z, r, fn) { for (var k in RP.City.tiles) { var t = RP.City.tiles[k]; if (!t.props || x < t.x0 - r || x > t.x0 + 256 + r || z < t.z0 - r || z > t.z0 + 256 + r) continue; var A = t.props[6]; if (A) for (var i = 0; i < A.length; i += 6) if (Math.abs(A[i] - x) < r && Math.abs(A[i + 2] - z) < r) fn(A[i], A[i + 2]); } }
  function taken(x, z) { for (var i = 0; i < X.at.length; i++) if (Math.hypot(X.at[i].x - x, X.at[i].z - z) < 9) return true; return false; }

  function keep(c) {   // a bus belongs in the lane by the kerb: it goes back there when it can (RP.Traffic.shift, if the traffic lends it), and doesn't leave it for nothing
    var p = c.p; if (!p || p.kind !== 0 || c.task || c.st || c.fear > 0 || c.holds.length || Math.abs(c.lat) > 0.4) return;
    if (p.rank === p.of - 1) c.swapT = Math.max(c.swapT, 3); else if (RP.Traffic.shift && !(c.kerbT > RP.G.time)) { c.kerbT = RP.G.time + 1.5; RP.Traffic.shift(c, 1); }
  }
  function look(c) {   // is there a stop ahead that this bus can still make?
    if (c.kind !== 'bus' || c.task || c.stopped > RP.G.time || c.st || c.fear > 0 || c.holds.length || !c.p || c.p.kind !== 0 || c.p.rank !== c.p.of - 1 || c.p.e.kind !== 'street' || c.p.tight) return;
    var best = null, need = Math.max(14, c.sp * c.sp / 3 + 6), e = c.p.e, room = (c.p.dir > 0 ? e.wr : e.wl) - c.p.off - c.hw;   // (from its flank to the kerb)
    if (room < -0.2 || room > 8) return;
    shelters(c.x, c.z, 70, function (x, z) {
      var dx = x - c.x, dz = z - c.z, f = dx * c.fx + dz * c.fz - 3.6, side = dz * c.fx - dx * c.fz, off = side - c.hw - room;   // (its front door comes to the shelter's near end)
      if (f < need || f > 65 || off < 0 || off > 4.5 || c.s + f + c.hl > c.p.stop - 1 || best && f > best.f || taken(x, z)) return; best = { f: f, x: x, z: z };
    });
    if (!best) return; var o = { c: c, v: c.v, x: best.x, z: best.z, t: -1, open: 0, on: 0, out: 0, who: [], held: 0, room: room, lat: Math.max(0, room - 0.5), task: null, m: null, let: 0 };
    o.task = c.task = { p: c.p, s: c.s + best.f, lat: 0, t: STAY + Math.random() * 4, then: function () { o.t = 0; X.served++; } }; X.at.push(o); o.props = c.v.props; c.v.props = true;
  }

  function door(v, k, out, d) { var c = Math.cos(v.yaw), s = Math.sin(v.yaw), x = SIDE - d, z = DOORS[k][0]; out.x = v.pos.x + x * c + z * s; out.z = v.pos.z - x * s + z * c; out.y = v.pos.y; return out; }
  var _a = {}, _b = {};
  // whoever stands at the very edge takes a step back when the bus comes in (traffic stops for people nearer than half a metre to its flank)
  function clear(o) {
    var P = RP.Peds, c = o.c; if (!P || !P.near || o.task.s - c.s > 22) return;
    P.near(o.x, o.z, 14, function (m) { if (m.keep || m.lead || m.mate || m.call || m.state !== 'act') return; var dx = m.pos.x - c.x, dz = m.pos.z - c.z, side = dz * c.fx - dx * c.fz + c.lat - o.lat - c.hw, f = dx * c.fx + dz * c.fz; if (f < 0 || side < 0.1 || side > 1.1) return; var b = 1.4 - side; P.go(m, m.pos.x - c.fz * b, m.pos.z + c.fx * b, 0.9, function () { P.act(m, 'idle', 6, c.v.pos); }); });
  }
  // how close to the kerb it can come: traffic keeps up to 2.2 m between the middle of a car and a person (a square round each, whichever way they face)
  // (somebody off the kerb, in the strip beside its lane, too: it stops further out, in its lane. It used to come up to them and stand there for good)
  function fit(o) {
    var c = o.c, E = RP.G.ents, end = o.task.s - c.s, i; for (i = 0; i < E.length; i++) { var e = E[i]; if (!e.pos || e.vehicle || e.inCar || e.alive === false || e.speed > 0.4) continue; var dx = e.pos.x - c.x, dz = e.pos.z - c.z, f = dx * c.fx + dz * c.fz; if (f < 0 || f > end + 8 || f > 34) continue; var side = dz * c.fx - dx * c.fz + c.lat; if (side < 1.95 || side > o.room + c.hw + 1.8) continue; o.lat = Math.max(0, Math.min(o.lat, side - 2.27)); }
  }
  function people(o, dt) {
    var P = RP.Peds, v = o.v; if (!P || !P.add || o.open < 0.9) return; o.let -= dt; if (o.let > 0) return; o.let = 0.9 + Math.random() * 0.7;
    if (o.out > 0 && P.n() < P.want() + 8) { o.out--; door(v, 1, _a, -0.1); door(v, 1, _b, 1.7 + Math.random()); var g = RP.W.ground(_b.x, _b.z, _a.y + 1.2).y, m = P.add({ x: _a.x, y: g, z: _a.z, yaw: Math.atan2(_b.x - _a.x, _b.z - _a.z) }, { mood: 'stand' }); if (m) { m.keep = false; P.go(m, _b.x, _b.z, 1.2, function () { P.join(m); }); } }
    if (o.on > 0 && o.task.t > SHUT + 3) {
      var I = RP.Idlers, b = -1, bd = 7; if (I) for (var i = 0; i < I.list.length; i++) { var q = I.list[i], d = Math.hypot(q.x - o.x, q.z - o.z); if (q.kind === 'bus' && d < bd) { bd = d; b = i; } }
      var w = b < 0 ? null : I.rouse(I.list[b], null, 0); if (!w && RP.Spots && RP.Spots.rider) w = RP.Spots.rider(o.x, o.z, 5); if (!w) { o.on = 0; return; } o.on--; X.boarded++; door(v, 0, _b, 0.55); w.keep = true; P.go(w, _b.x, _b.z, 1.5, function () { door(v, 0, _a, -0.3); P.go(w, _a.x, _a.z, 1.0, function () { P.remove(w); }); }); o.who.push(w);
    }
  }

  X.step = function (dt) {
    if (fled.length) out(dt);
    var L = RP.Traffic && RP.Traffic.cars, i; if (!L || !RP.City || !RP.City.tiles) return;
    if (++tick % 12 === 0) for (i = 0; i < L.length; i++) if (L[i].kind === 'bus') { keep(L[i]); look(L[i]); }
    for (i = X.at.length - 1; i >= 0; i--) {
      var o = X.at[i], c = o.c, t = o.task, here = c.task === t && c.v === o.v && RP.Vehicles.list.indexOf(o.v) >= 0;
      if (here && o.t < 0) { if (t.s - c.s < 9 + 2.4 * o.lat) t.lat = o.lat; if (c.sp < 0.4 && c.why === 'block') { if ((o.held += dt) > 7) { c.task = null; c.lt = 0; } } else o.held = 0; if (tick % 20 === 0) clear(o); if (tick % 6 === 0) fit(o); continue; }   // (it comes over late, past the last parked car; from a lane further out it needs a longer run)
      if (here) { o.t += dt; var want = o.t > 0.9 && t.t > SHUT ? 1 : 0; if (want && !o.said) { o.said = 1; o.out = 1 + Math.random() * 3 | 0; o.on = 1 + Math.random() * 3 | 0; RP.emit('bus', { do: 'doors', v: o.v, pos: o.v.pos }); } if (!want && o.said === 1 && t.t <= SHUT) { o.said = 2; RP.emit('bus', { do: 'shut', v: o.v, pos: o.v.pos }); } o.open = M.clamp(o.open + (want ? dt : -dt) / 1.1, 0, 1); people(o, dt); continue; }
      if (o.open > 0) { o.open = Math.max(0, o.open - dt * 2); if (o.open > 0 && c.v === o.v) continue; }
      if (o.t >= 0) RP.emit('bus', { do: 'off', v: o.v, pos: o.v.pos }); c.stopped = RP.G.time + 14; if (o.props) o.v.props = o.props; else delete o.v.props; o.who.forEach(function (m) { if (!m.gone) { m.keep = false; RP.Peds.join(m); } }); X.at.splice(i, 1);   // (who didn't make it walks on)
    }
  };

  // ------------------------------------------------------------------ what you see: the open doorway, and the two leaves of each door
  var matIn = null, matLeaf = null, matGlass = null;
  // The body of the bus is one closed skin, so what lies behind an open door is worked out in the picture of the doorway: a ray into a room 2.3 m
  // deep with a floor, a far side with windows, a lit ceiling and a yellow pole
  function inside() {
    return new T.ShaderMaterial({ uniforms: { uL: { value: new T.Color(1, 1, 1) }, uI: { value: 0.1 } }, vertexShader: 'varying vec3 vP, vE; void main(){ vP = position; vE = (inverse(modelMatrix) * vec4(cameraPosition, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: ['uniform vec3 uL; uniform float uI; varying vec3 vP, vE;', 'void main(){ vec3 o = vP, d = normalize(vP - vE); d.z = min(d.z, -1e-4); vec3 lo = vec3(-1.5, -0.99, -2.3), hi = vec3(1.5, 1.45, 0.0), t = max((lo - o) / d, (hi - o) / d); float k = min(min(t.x, t.y), t.z); vec3 p = o + d * k, c; float open = 0.0;',
        ' if (k == t.y) { if (d.y < 0.0) { c = vec3(0.035, 0.037, 0.042); if (p.z > -0.09) c = vec3(0.55, 0.38, 0.03); } else c = vec3(0.5) + (abs(p.z + 0.5) < 0.12 ? 1.2 : 0.0); }',
        ' else if (k == t.z) { c = vec3(0.30, 0.31, 0.32); if (p.y > 0.0 && p.y < 1.0 && fract(p.x / 1.4 + 0.5) > 0.05) { c = vec3(0.30, 0.36, 0.42); open = 1.0; } else if (p.y < -0.45 && p.y > -0.99) c = vec3(0.02, 0.035, 0.09); }', ' else c = vec3(0.24, 0.25, 0.26);',
        ' vec2 q = o.xz - vec2(0.24, -0.42), e = normalize(d.xz); float b = -dot(q, e), m = length(q + e * b); if (b > 0.0 && b / length(d.xz) < k && m < 0.02) { c = vec3(0.75, 0.5, 0.03) * (0.5 + 0.5 * sqrt(1.0 - m * m / 0.0004)); open = 0.0; }',
        ' float in_ = exp(p.z * 0.5); gl_FragColor = vec4(c * (open > 0.5 ? uL * 0.7 : uL * 0.45 * in_ + uI), 1.0);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n') });
  }
  function doors() {
    var g = new T.Group(); g.matrixAutoUpdate = false; g.leaves = []; if (!matIn) { matIn = inside(); matLeaf = new T.MeshStandardMaterial({ color: RP.col(0x1a1c1f), roughness: 0.5, metalness: 0 }); matGlass = new T.MeshStandardMaterial({ color: RP.col(0x20282c), roughness: 0.08, metalness: 0, transparent: true, opacity: 0.45 }); }
    DOORS.forEach(function (d) {
      var w = d[1], q = new T.Mesh(new T.PlaneGeometry(w, HIGH), matIn); q.rotation.y = -Math.PI / 2; q.position.set(SIDE - 0.004, FOOT + HIGH / 2, d[0]); g.add(q);
      var st = new T.Mesh(new T.BoxGeometry(0.3, 0.05, w), matLeaf); st.position.set(SIDE + 0.14, FOOT, d[0]); g.add(st);
      [-1, 1].forEach(function (s) { var h = new T.Group(), f = new T.Mesh(new T.BoxGeometry(0.035, HIGH, w / 2 - 0.01), matLeaf), p = new T.Mesh(new T.BoxGeometry(0.045, HIGH - 0.34, w / 2 - 0.13), matGlass); h.position.set(SIDE - 0.03, FOOT + HIGH / 2, d[0] + s * w / 2); f.position.z = p.position.z = -s * w / 4; h.add(f); h.add(p); h.s = s; g.add(h); g.leaves.push(h); });
    });
    RP.R.scene.add(g); return g;
  }
  X.frame = function () {
    var n = 0; for (var i = 0; i < X.at.length; i++) {
      var o = X.at[i], v = o.v, h = v.h; if (!h || h.i < 0 || o.t < 0 && !o.open) continue; var k = o.open * o.open * (3 - 2 * o.open), low = M.clamp(o.t < 0 ? 0 : o.t / 1.2, 0, 1) * (o.said === 2 || o.c.task !== o.task ? k : 1), P = v.rpos || v.pos;
      RP.Cars.put(h, P.x, P.y - 0.035 * low, P.z, v.ryaw == null ? v.yaw : v.ryaw, v.rpitch || 0, (v.rroll || 0) + 0.035 * low);
      if (k > 0 && h.lvl < 3 && h.kind === 'bus') { var g = pool[n] || (pool[n] = doors()); n++; g.visible = true; g.matrix.copy(h.m); g.matrixWorldNeedsUpdate = true; g.leaves.forEach(function (l) { l.rotation.y = -l.s * k * 1.5; }); }
    }
    if (n) { var u = matIn.uniforms, N = RP.night || 0; u.uL.value.setScalar(0.1 + 0.55 * (1 - N)); u.uI.value = 0.10 + 0.25 * N; }
    for (; n < pool.length; n++) pool[n].visible = false;
  };
  // somebody takes the bus: those who ride in it come out by both doors, one after the other, and run
  var fled = []; function flee(v, pos) { if (!(v.ride >= 0) || !RP.Peds || !RP.Peds.add) return; fled.push({ v: v, n: Math.min(RP.R.qname === 'low' ? 4 : 7, 2 + v.ride * 2), t: 0.2, pos: { x: pos.x, y: pos.y, z: pos.z }, k: 0 }); v.ride = -1; }
  RP.on('crime', function (e) { if (e.kind === 'carjack' && e.vehicle && (e.vehicle.type === 'bus' || e.vehicle.type === 'topdeck')) flee(e.vehicle, e.pos || e.vehicle.pos); });
  function out(dt) { for (var i = fled.length - 1; i >= 0; i--) { var f = fled[i]; if ((f.t -= dt) > 0) continue; if (!f.n-- || RP.Vehicles.list.indexOf(f.v) < 0 || Math.abs(f.v.v) > 2.5) { fled.splice(i, 1); continue; } f.t = 0.35 + Math.random() * 0.4; door(f.v, f.k++ % 2, _a, 0.05); var m = RP.Peds.add({ x: _a.x, y: RP.W.ground(_a.x, _a.z, _a.y + 1.2).y, z: _a.z, yaw: f.v.yaw - Math.PI / 2 }, { mood: 'run', at: f.pos }); if (m) X.fled = (X.fled || 0) + 1; if (m && m.scare) m.scare(f.pos, 4); } }

  X.clear = function () { fled.length = 0;  X.at.forEach(function (o) { if (!o.props) delete o.v.props; }); X.at.length = 0; X.frame(); };
  RP.sys.add('stops', { order: 41, step: X.step, frame: X.frame, clear: X.clear });
})();
