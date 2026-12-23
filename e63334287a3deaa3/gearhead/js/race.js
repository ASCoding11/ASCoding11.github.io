/* Idle Garage Tycoon races: time trials through checkpoint gates. The page drives; core.js checks the order and pays.
   A run: drive into the start arch, press E, 3-2-1, then every gate in order (the next one glows gold, the rest are
   hidden), laps as the race says, and the finish. The best run is saved as a ghost (x, z, yaw ten times a second)
   and replayed as a see-through car next time. */
(function () {
  'use strict';
  var GH = window.GH, M = GH.models;
  GH.Race = function (world, scene, core) {
    var R = { run: null }, L = world.L;
    var gateG = new THREE.TorusGeometry(1, 0.06, 8, 48), on = new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.85 }), off = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
    var gates = [], beacon = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 60, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffd24a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }));
    beacon.visible = false; scene.add(beacon);
    var ghost = null;
    function course(id) { return L.RACES[id]; }
    R.near = function (x, z) {   // which start arch the car is in, if any
      for (var id in L.RACES) { var s = L.RACES[id].start; if (Math.hypot(x - s.x, z - s.z) < 9) return id; }
      return null;
    };
    R.can = function (id) { var r = GH.DATA.RACES.filter(function (x) { return x.id === id; })[0]; return !!r && (!r.need || core.has(r.need)); };
    function dirAt(c, i) {   // the way the course runs through gate i
      var n = c.cps.length, a = i === 0 ? c.start : c.cps[(i - 1 + n) % n], b = c.cps[i];
      return Math.atan2(b.x - a.x, b.z - a.z);
    }
    R.start = function (id, car, carId) {
      var c = course(id), def = GH.DATA.RACES.filter(function (x) { return x.id === id; })[0];
      if (!R.can(id) || !core.raceStart(id, c.cps.length)) return false;
      gates.forEach(function (g) { scene.remove(g); }); gates = [];
      c.cps.forEach(function (p, i) {
        var g = new THREE.Mesh(gateG, off); g.scale.set(c.w / 2, 4.5, 1); g.position.set(p.x, 0.5, p.z); g.rotation.y = dirAt(c, i);
        scene.add(g); gates.push(g);
      });
      car.x = c.start.x; car.z = c.start.z; car.yaw = c.start.yaw; car.vx = car.vz = 0;
      var rec = core.S.races[id];
      if (ghost) { scene.remove(ghost); ghost = null; }
      if (rec && rec.ghost && rec.ghost.length > 6) { ghost = M.car(carId || 'coupe', {}, { ghost: true }); scene.add(ghost); }
      R.run = { id: id, def: def, c: c, phase: 'count', t: -3, next: 0, lap: 0, rec: [], recT: 0, ghost: rec && rec.ghost, beep: 3 };
      R.show();
      return true;
    };
    R.show = function () {
      var r = R.run; if (!r) return;
      var n = r.c.cps.length, cur = r.next % n, last = r.lap === r.def.laps - 1 && cur === n - 1;
      gates.forEach(function (g, i) { g.material = i === cur ? on : off; g.visible = i === cur || i === (cur + 1) % n; });
      var p = r.c.cps[cur]; beacon.visible = true; beacon.position.set(p.x, 30, p.z); beacon.material.color.setHex(last ? 0x4fb06a : 0xffd24a);
    };
    R.target = function () { var r = R.run; return r ? r.c.cps[r.next % r.c.cps.length] : null; };
    // returns events for the page: {beep}, {go}, {cp}, {lap}, {done: result}
    R.update = function (dt, car) {
      var r = R.run; if (!r) return null;
      var ev = null;
      r.t += dt;
      if (r.phase === 'count') {
        car.vx = car.vz = 0; car.x = r.c.start.x; car.z = r.c.start.z; car.yaw = r.c.start.yaw;
        var shown = Math.ceil(-r.t - 1e-9);
        if (shown !== r.beep + 1 && shown > 0 && shown <= 3 && shown !== r.shown) { r.shown = shown; ev = { beep: shown }; }
        if (r.t >= 0) { r.phase = 'run'; r.t = 0; ev = { go: true }; }
        return ev;
      }
      r.recT += dt;
      if (r.recT >= 0.1) { r.recT -= 0.1; if (r.rec.length < 6000) r.rec.push(Math.round(car.x * 10) / 10, Math.round(car.z * 10) / 10, Math.round(car.yaw * 100) / 100); }
      var n = r.c.cps.length, p = r.c.cps[r.next % n];
      if (Math.hypot(car.x - p.x, car.z - p.z) < r.c.w / 2 + 1.5) {
        core.raceCheckpoint(r.lap * n + (r.next % n));
        r.next++;
        if (r.next % n === 0) {
          r.lap++;
          if (r.lap >= r.def.laps) { var res = core.raceFinish(Math.round(r.t * 100) / 100, r.rec); R.stop(); return { done: res, time: r.t, id: r.id }; }
          ev = { lap: r.lap + 1 };
        } else ev = { cp: true };
        R.show();
      }
      // the ghost of the best run
      if (ghost && r.ghost) {
        var k = r.t * 10, i = Math.floor(k), f = k - i, g = r.ghost;
        if ((i + 1) * 3 + 2 < g.length) {
          var a = i * 3, b = a + 3, dy = g[b + 2] - g[a + 2]; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
          ghost.visible = true; ghost.position.set(g[a] + (g[b] - g[a]) * f, 0, g[a + 1] + (g[b + 1] - g[a + 1]) * f); ghost.rotation.y = g[a + 2] + dy * f;
        } else ghost.visible = false;
      }
      return ev;
    };
    R.stop = function () {
      if (R.run && R.run.phase) core.raceCancel();
      R.run = null; gates.forEach(function (g) { scene.remove(g); }); gates = []; beacon.visible = false;
      if (ghost) { scene.remove(ghost); ghost = null; }
    };
    R.medalFor = function (id, t) { var d = GH.DATA.RACES.filter(function (x) { return x.id === id; })[0]; return t <= d.gold ? 3 : t <= d.silver ? 2 : t <= d.bronze ? 1 : 0; };
    return R;
  };
})();
