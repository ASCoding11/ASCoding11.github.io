/*
 * The penthouse in Hale Meridian (RP.Rooms.all.penthouse): nobody is ever home. The second elevator on the 48th floor goes on up for whoever has a hand for its panel; upstairs a silent
 * alarm counts from the moment the doors open: twenty-five seconds to the panel on the wall beside them, or the bell rings on 57th Street. Behind a locked door: Hale's wall of keys.
 * What it's made of: tools/rooms/rooms/penthouse.py.
 */
(function () {
  'use strict';
  var SECS = 25, ids = [], room, late = null, armed = true, beep = 0, was = false;
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; play('bell.shop', p.pos, 0.4); }); }
  function use(id, u) { u.id = 'penthouse.' + id; ids.push(u.id); RP.Use.add(u); }
  room = RP.Rooms.add({
    id: 'penthouse', at: { x: 210.6, z: -1018.95, yaw: Math.PI }, lift: 319.85, noWall: true, view: 'city', a: 1, b: 0,
    lazy: function () { var p = RP.G.player; return !RP.Story || RP.Rooms.here === RP.Rooms.all.office || !!p && p.pos.y > 290 && p.pos.y < 360; },   // (it comes in while you are on 48)
    rob: { not: ['the-viewing', 'the-quiet-room'], safe: { cash: [5200, 8200] }, cases: { a: [2600, 2.6], b: [3100, 3] },
      things: { watch: { cash: [1500, 2100], sec: 0.8, label: 'Take the watch' }, decanter: { cash: [240, 340], sec: 0.9, label: 'Take the crystal' } } },
    use: function (r) {
      var p = r.points, door = r.parts.keys; ids = []; late = null; armed = true; was = false; door.lock('Locked');
      use('down', { at: p.lift, r: 1.1, rank: 1, get label() { return RP.t('Take the elevator down'); }, fn: function () { var o = RP.Rooms.all.office; if (o.st === 'in') put(o.points.lift2, o.points.lift2.yaw + Math.PI); } });
      use('panel', { at: p.panel, r: 0.9, rank: 4, hold: 3.4, get label() { return RP.t('Turn off the alarm'); }, when: function () { return armed && !!r.rob && !r.rob.alarm; }, fn: function () { armed = false; r.rob.bell = null; r.rob.power = false; play('mech.open', p.panel, 0.5); RP.emit('sub', RP.t('The little red light goes green. Nobody was home anyway.'), 3); } });
      use('pick', { at: p.keysdoor, r: 1.1, rank: 3, hold: 3.6, get label() { return RP.t('Pick the lock'); }, when: function () { return !!door.locked; }, fn: function (w) { door.unlock(); play('mech.open', w.pos, 0.6); RP.emit('crime', { kind: 'burglary', pos: w.pos, by: w, loud: 0 }); } });
      use('in', { at: p.keysin, r: 0.9, rank: 3, get label() { return RP.t('Unlock the door'); }, when: function () { return !!door.locked; }, fn: function () { door.unlock(); } });
      use('wall', { at: p.keywall, r: 1.1, rank: 0, get label() { return RP.t('Look at the keys'); }, fn: function () { RP.emit('sub', RP.t('Nine hundred front doors, and every tag has a name on it. One hook is empty.'), 5); } });
    },
    leave: function () { ids.forEach(RP.Use.del); ids = []; },
    step: function (r, dt) {
      var h = RP.Clock.h, n = h < 7 || h >= 19, o = r.rob, here = RP.Rooms.here === r; if (n !== late) { late = n; r.light(n ? 0.1 : 1, n ? 1 : 0, 2); }
      if (!o) return; if (here && !was && armed && !o.alarm) { o.bell = SECS; beep = 0; RP.emit('sub', RP.t('A small red light starts to count. The panel is beside the elevator.'), 4); } else if (!here && was && armed && !o.alarm) o.bell = null; was = here;
      if (here && armed && o.bell > 0 && (beep -= dt) <= 0) { beep = o.bell > 10 ? 1 : 0.45; play('mech.hammer', r.points.panel, 0.25); }
    }
  });
})();
