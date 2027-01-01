/* The people on the delivery bikes near you (RP.Saddle): js/couriers.js moves the bikes, js/cars.js draws a simple figure on each; for the two or
 * three nearest that figure is put away and somebody real sits there instead, with a helmet, pedalling (RP.Vehicles.pose, the same as for you).
 * A few bodies are made once and handed round. None on Low.   RP.Saddle.list: { r: the rider of RP.Couriers, a: actor }
 *   RP.Saddle.who(v)   the body of whoever sits on this bike now, or null (for RP.Peds.add({..}, { body: .. }) when they are pulled off)
 */
(function () {
  'use strict';
  var X = RP.Saddle = { list: [] }, L = X.list, G = RP.G, N = { low: 0, medium: 2, high: 4 }, R = { medium: 34, high: 46 }, pool = [], made = 0, tick = 0, near = [];
  var WHO = ['nym10', 'nym04', 'nyf05', 'nym02', 'nym13', 'nym08', 'nym03', 'nyf09', 'nym05', 'nym11'], HELMETS = ['#e9e6dc', '#23262b', '#b8332a', '#23262b', '#2d5f8a', '#d9b52e'];
  // the same person on the same bike whenever you look
  function whoOf(v) { for (var i = 0; i < WHO.length; i++) { var n = WHO[(v.uid + i) % WHO.length]; if (RP.Chars.template(n) && !L.some(function (o) { return o.n === n; })) return n; } return null; }
  function take(r) {
    var v = r.v, n = whoOf(v), a = null, i; if (!n) return false; if (RP.Crowd && RP.Crowd.ask) RP.Crowd.ask(n); for (i = 0; i < pool.length; i++) if (pool[i].body === n) { a = pool.splice(i, 1)[0]; break; }
    if (!a) { if (G.time < made) return false; made = G.time + 0.25; a = RP.Chars.spawn('guest', { body: n, tint: 'none', plain: true }); RP.R.scene.add(a.root); }
    a.resetAnim(); a.root.visible = true; a._fresh = 3; a.wear({ hat: 'bike', color: HELMETS[v.uid % HELMETS.length] }); a.playFull('sitIdle', { fade: 0, loop: true, hold: true }); L.push({ r: r, a: a, n: n, look: 0, to: 0, t: 1 }); return true;
  }
  function give(i) { var o = L.splice(i, 1)[0]; o.a.root.visible = false; pool.push(o.a); if (pool.length > 5) pool.shift().dispose(); }
  function on(r) { var v = r.v; return RP.Couriers.list.indexOf(r) >= 0 && v.h && v.g && !v.empty && !v.dead && !v.driver && (v.ctl || v.rail); }
  function choose() {
    var cam = RP.R.camera.position, n = RP.touch ? Math.min(1, N[RP.R.qname] || 0) : N[RP.R.qname] || 0, far = R[RP.R.qname] || 34, i; near.length = 0;
    RP.Couriers.list.forEach(function (r) { var P = r.v.rpos || r.v.pos, mine = L.some(function (o) { return o.r === r; }), d = Math.hypot(P.x - cam.x, P.y - cam.y, P.z - cam.z) * (mine ? 0.85 : 1); if (d < far && on(r)) near.push([d, r]); }); near.sort(function (a, b) { return a[0] - b[0]; }); near.length = Math.min(near.length, n);
    for (i = L.length - 1; i >= 0; i--) if (!near.some(function (q) { return q[1] === L[i].r; })) give(i); for (i = 0; i < near.length; i++) if (!L.some(function (o) { return o.r === near[i][1]; }) && !take(near[i][1])) break;
  }
  function frame(dt, sdt) {
    if (!RP.Couriers || !RP.Vehicles.pose) return; dt = sdt == null ? dt : sdt; if (--tick < 0) { tick = 8; choose(); }
    for (var i = L.length - 1; i >= 0; i--) {
      var o = L[i], v = o.r.v, a = o.a; if (!on(o.r)) { give(i); continue; } var P = v.rpos || v.pos; RP.Cars.person(v.h, -1);
      v.g.position.copy(P); v.g.rotation.set(v.rpitch || 0, v.ryaw == null ? v.yaw : v.ryaw, v.rroll || 0, 'YXZ'); a.root.position.copy(P); a.root.rotation.set(0, v.g.rotation.y, 0);
      // eyes on the road, now and then over a shoulder; into the turn when there is one
      if ((o.t -= dt) < 0) { o.t = 1.5 + Math.random() * 4; o.to = Math.random() < 0.3 ? (Math.random() < 0.5 ? -0.8 : 0.8) : 0; } o.look = RP.M.damp(o.look, RP.M.clamp(o.to + (v.steer || 0) * 0.8, -1, 1), 5, dt);
      a.airborne = true; a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.setAim(0, o.look); a.update(dt); RP.Vehicles.pose({ vehicle: v, actor: a, aiming: false, hipT: 0 });
      // (the wrists end a little over the bars: down onto the grips)
      for (var k = 0; k < 2; k++) { var sd = k ? 'r' : 'l', b = a.bones; b['hand_' + sd].getWorldPosition(_h); _h.y -= X.down; _h.x -= Math.sin(v.yaw) * X.back; _h.z -= Math.cos(v.yaw) * X.back; b['upperarm_' + sd].getWorldPosition(_p).add(_d.set(k ? -0.7 : 0.7, -0.7, -0.3).applyQuaternion(v.g.quaternion)); RP.Chars.ikPole(b['upperarm_' + sd], b['lowerarm_' + sd], b['hand_' + sd], _h, _p, 1); }
    }
  }
  var _h = new THREE.Vector3(), _p = new THREE.Vector3(), _d = new THREE.Vector3(); X.down = 0.045; X.back = 0.02;
  // `a` sits on `v` as it stands this moment, helmet on and hands on the bars: where a fall off it begins (js/couriers.js)
  X.sit = function (v, a) {
    v.g.position.copy(v.pos); v.g.rotation.set(v.rpitch || 0, v.yaw, v.rroll || 0, 'YXZ'); a.root.position.copy(v.pos); a.root.rotation.set(0, v.yaw, 0);
    a.wear({ hat: 'bike', color: HELMETS[v.uid % HELMETS.length] }); a.playFull('sitIdle', { fade: 0, loop: true, hold: true }); a.airborne = true;
    a.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); a.setAim(0, 0); a.update(1 / 60); RP.Vehicles.pose({ vehicle: v, actor: a, aiming: false, hipT: 0 }); a.airborne = false;
  };
  X.who = function (v) { for (var i = 0; i < L.length; i++) if (L[i].r.v === v) return L[i].n; return null; };
  function clear() { while (L.length) give(0); pool.forEach(function (a) { a.dispose(); }); pool.length = 0; made = 0; }
  RP.sys.add('saddle', { order: 40.8, clear: clear, frame: frame });
})();
