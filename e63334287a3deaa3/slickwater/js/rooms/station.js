/*
 * The closed station under City Hall (tools/rooms/rooms/station.py): the last job there is js/story/m11.js. It stands inside City Hall's own walls with
 * its platform 1.1 m over the street, so the track lies on the ground; its lamps, its train and its two ways out are here.
 *   RP.Station.run()     a train goes round the loop now (it does so by itself every minute or two while you are there) · .due  seconds until the next
 *   RP.emit('train')     the same, from a mission
 */
(function () {
  'use strict';
  var RAD = Math.PI / 180, RT = 56.1, ZC = -43.3, V = 7.5, GAP = 15.3, TOP = 42, S = RP.Station = { due: 20, t: null, cars: [] }, room, tubes = null, asked = false, hurt = 0, _p = { x: 0, y: 0, z: 0 };
  function mission() { var m = RP.Story && RP.Story.now; return m && m.id === 'last-stop' ? m : null; }
  function step() { var m = mission(); return m ? m.step : -1; }
  function been() { return !!(RP.Run && RP.Run.done && RP.Run.done('last-stop')); }
  function polar(q) { return { r: Math.hypot(q.x, q.z - ZC), t: Math.atan2(q.x, q.z - ZC) / RAD }; }
  function go(at) { if (RP.Game && RP.Game.go) RP.Game.go(at); }
  // where people can't step: over the platform's edge and the side of its steps (the player may jump)
  function nav(x, z) { var p = polar({ x: x, z: z }); return !(p.t < 24.7 && Math.abs(p.r - 58.3) < 0.36); }

  // City Hall is solid right through (js/city/landmarks/downtown.js): it gives way while somebody is down here, and only then, or you could walk into it from the park
  var solid = [], wait = 0;
  function hall(r, dt) {
    var p = RP.G.player, s = step(), on = p && r.has(p.pos.x, p.pos.z, p.pos.y) || s > 0 && s < 5 || RP.G.loading && r.asked2; if ((wait -= dt) > 0 && on === !!solid.length) return; wait = 0.5;
    if (!on) { shut(); return; } var c = r.at(0, 0, 11), n = solid.length; RP.W.near(c.x, c.z, 1, []).forEach(function (b) { if (!b.room && !b.off && b.hx > 8 && b.hz > 8) { b.off = true; solid.push(b); } }); if (solid.length !== n) { RP.W.navStale = true; if (RP.Inside) RP.Inside.stale(r); }
  }
  function shut() { if (solid.length) { solid.forEach(function (b) { b.off = false; }); solid = []; RP.W.navStale = true; } }

  room = RP.Rooms.add({ id: 'station', at: { x: 921.99, z: 5230.58, yaw: 3.0607 }, lift: 1.1, noWall: true, nav: nav, lazy: function () { return !RP.Story || !!mission(); },
    use: function (r) {
      var c = r.parts.car; S.cars = [0, 1, 2].map(function (i) {
        var g = i ? c.g.clone() : c.g, b = RP.W.addBox({ x: r.x, z: r.z, y0: 0.2, y1: 3.6, hx: 7.3, hz: 1.32, yaw: 0, mat: 'metal', kind: 'train', room: 'station', live: true }); r.boxes.push(b); b.off = true; if (i) r.root.add(g); g.matrixAutoUpdate = false; g.visible = false; return { g: g, b: b, t: 0 };
      });
      S.t = null; S.due = 25;
      RP.Use.add({ id: 'station.up', at: r.points.up, r: 1.8, label: RP.t('Climb up to the park'), when: function () { return !mission(); }, fn: function () { go({ x: 1027, y: 0.15, z: 5275, yaw: -1.7 }); } });
      RP.Use.add({ id: 'station.way', at: r.points.way, r: 2.2, label: RP.t('Follow the tunnel up'), when: function () { var s = step(); return s < 0 || s >= 4; }, fn: function () { go({ x: 1010, y: 0.15, z: 5492, yaw: 0 }); } });
    },
    leave: function () { shut(); RP.Use.del('station.up'); RP.Use.del('station.way'); S.cars = []; S.t = null; if (tubes) { tubes.stop(0.3); tubes = null; } },
    step: function (r, dt) {
      hall(r, dt);
      var m = mission(), s = step(), d = r.parts.cabin, p = RP.G.player; if (d) { var open = m && (s > 2 || m.open); d.lock(!!m && !open); if (open && !d.want) d.open(1, r.points.cabindoor); }
      ['breaker1', 'breaker2'].forEach(function (b) { var l = r.parts['lever_' + b]; if (!l) return; var down = m && s === 1 && m.pulled > 0 && !RP.Use.all['last-stop.' + b] || s > 1 ? 1 : 0; if (l.t !== down) { l.t += Math.max(-dt * 3, Math.min(dt * 3, down - l.t)); l.tilt(l.t * 2.2); } });
      if (RP.Rooms.here !== r) { if (S.t == null) return; } else if (S.t == null && !(m && s < 4) && (S.due -= dt) < 0) S.run();
      if (S.t == null) return; S.t += V / RT / RAD * dt; if (S.t - GAP * 2 > TOP) { S.t = null; S.due = 70 + Math.random() * 50; S.cars.forEach(function (c) { c.g.visible = false; c.b.off = true; }); return; }
      var q = p ? polar(r.loc(p.pos.x, p.pos.z)) : null;
      S.cars.forEach(function (c, i) {
        var t = c.t = S.t - i * GAP, on = Math.abs(t) < TOP, a = t * RAD, x = RT * Math.sin(a), z = ZC + RT * Math.cos(a), w = r.at(x, 0, z); c.g.visible = on; c.b.off = !on; if (!on) return;
        c.g.matrix.makeRotationY(a); c.g.matrix.setPosition(x, 0, z); c.g.updateMatrixWorld(true); RP.W.shift(c.b, w.x, w.z, a + r.yaw, 0.2, 3.6);
        if (q && hurt <= 0 && p.alive && !p.vehicle && p.pos.y < 0.9 && Math.abs(q.r - RT) < 1.75 && q.t - t > -7 && q.t - t < 9.2) { hurt = 1; var k = new THREE.Vector3(-r.s, 0.35, -r.c), o = q.r > RT ? 1 : -1; k.x *= -o; k.z *= -o; p.takeDamage(40, { dir: k.clone().normalize(), force: 4, vehicle: true }); if (p.alive && RP.Player.tumble) RP.Player.tumble(p, k.multiplyScalar(5)); }
      });
    },
    frame: function (r) {
      var A = RP.Audio; if (S.t == null) { if (tubes) { tubes.stop(0.8); tubes = null; } return; }
      var a = Math.max(-40, Math.min(40, S.t - GAP)) * RAD, w = r.at(RT * Math.sin(a), 0.5, ZC + RT * Math.cos(a)), near = RP.G.player ? Math.max(0, 1 - Math.hypot(RP.G.player.pos.x - w.x, RP.G.player.pos.z - w.z) / 30) : 0;
      if (!tubes && A && A.has) { if (A.has('train.bridge')) tubes = A.loop('train.bridge', { pos: w, gain: 0.9, bus: 'amb', ref: 9, roll: 1.2, rev: 0.8, fade: 0.8 }); else if (!asked) { asked = true; A.load(['bridge']).then(function () { asked = false; }); } }
      if (tubes) tubes.at(w.x, w.y, w.z); if (near > 0.2 && RP.Cam && RP.Cam.shakeK < 0.12) RP.Cam.shake(near * 0.02);
    }
  });
  S.run = function () { if (S.t == null && S.cars.length) { S.t = -TOP; hurt = 0; } };
  RP.on('train', S.run);

  // the way down, once you have been: the stairs of the open station across the street, and a door they don't mention
  RP.sys.add('station', { order: 71, frame: function () { if (RP.Use.all['station.in'] || !RP.G.player) return; RP.Use.add({ id: 'station.in', at: { x: 1031, y: 0.15, z: 5272 }, r: 3.4, label: RP.t('Down to the closed station'), when: function (p) { return been() && !(RP.Story && RP.Story.now) && !p.vehicle; }, fn: function () { var o = room.points.platform; if (o) go({ x: o.x, y: o.y, z: o.z, yaw: o.yaw }); } }); } });
})();
