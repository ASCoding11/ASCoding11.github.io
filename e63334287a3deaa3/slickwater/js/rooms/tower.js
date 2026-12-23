/*
 * The lobby of Hale Meridian on 57th Street (RP.Rooms.all.tower): marble and bronze, Stroud's desk, the elevators, and behind two staff doors the corridor, the plant room, the
 * store with the window cleaners' cradle, a broom closet and the service stairs. What it's made of: tools/rooms/rooms/tower.py. Missions 15 and 16 find their places here by
 * name (tower.lift, tower.guards ...). The staff doors are only open to those whom Mr. Hale shows round.
 */
(function () {
  'use strict';
  var room, was = null;
  function step() { var m = RP.Story && RP.Story.now; return m && m.id === 'the-viewing' ? m.def.steps[m.step] && m.def.steps[m.step].id : null; }
  room = RP.Rooms.add({
    id: 'tower', at: { x: 210.6, z: -982.6, yaw: Math.PI }, a: 1, b: 0, landmark: 'haleMeridian',
    use: function () { was = null; },
    step: function (r, dt) {
      var s = step(), m = RP.Story && RP.Story.now, p = RP.G.player, open = s === 'round', i, g, d;
      if (was !== open) { was = open; ['staffE', 'staffW', 'closet'].forEach(function (n) { var q = r.parts[n]; if (!q) return; if (open) q.lock(false); else { if (q.want) q.open(0); q.lock('Staff only'); } }); }
      // the long walk out: two rows of people, and every head turns as you pass
      if (s === 'leave' && p) for (i = 0; i < 12; i++) if ((g = m.men['row' + i]) && g.pos) { d = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z) - g.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); g.yaw += d * Math.min(1, dt * 3); }
    }
  });
})();
