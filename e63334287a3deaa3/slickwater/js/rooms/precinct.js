/*
 * City Patrol, 35th Street (RP.Rooms.all.precinct): hall and desk, cells, car park; upstairs the squad room, the interview room and the evidence cage; a
 * stair to the roof door. What it's made of: tools/rooms/rooms/precinct.py. The mission 'evidence' (story/m08.js) finds its places here by name.
 */
(function () {
  'use strict';
  var P = 'precinct', M8 = 'evidence';
  function room() { var r = RP.Rooms.all[P]; return r.st === 'in' ? r : null; }
  function story() { return RP.G.mission && RP.G.mission.id === M8 ? RP.G.mission : null; }
  RP.Rooms.add({ id: P, at: { x: -475.68, z: 783.555, yaw: Math.PI }, stairs: [[8.13, 0.9], [8.13, 9.6], [6.4, 9.6]],
    flights: [{ line: [[8.1, 10.2], [8.1, 17.2]], y: [4.1, 7.9] }],   // (and on up to the roof door: without it nobody but the player finds the way there)
    use: function (r) {
      var roll = r.parts.roll0; RP.Use.add({ id: 'precinct.shutter', at: r.points.shutter, r: 1.6, get label() { return roll.want ? RP.t('Lower the shutter') : RP.t('Raise the shutter'); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
    },
    leave: function () { RP.Use.del('precinct.shutter'); },
    frame: function (r) { var m = story(), b = r.parts.notebook, c = r.parts.cell; if (b && b.g.visible === !!(m && m.book)) b.show(!(m && m.book)); if (c && !c.want) c.lock(!!m && !m.free); if (m && m.open && r.parts.cage.locked) r.parts.cage.unlock(); } });
  // the mission's keys and picks turn these (an event with one name in it, 'precinct.cage'; a door's own has two)
  RP.on('door', function (n) { var r = room(), k = /^precinct\.(cage|cell)$/.exec(n); if (!r || !k) return; r.parts[k[1]].unlock(); });
})();
