/* Cherry Street Deli (RP.Rooms.all.deli), the corner shop by the viaduct: a front door, a staff door in the side street. What it's made of: tools/rooms/rooms/deli.py. */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'deli', at: { x: 2132.419, z: 4783.914, yaw: 0.6313 },
    rob: { clerk: { kind: 'guest' }, till: { cash: [120, 260] }, snack: 7, safe: { cash: [900, 1500] }, fuse: 'fuse', bell: 6, staff: function (q) { return q.x > 3 && q.z > 4.7 || q.x < -3.4 && q.z < 7.6; } } });
})();
