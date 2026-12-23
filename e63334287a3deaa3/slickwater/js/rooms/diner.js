/* Nell's Diner (RP.Rooms.all.diner), open day and night: the front door on the corner, the staff door in the side street. What it's made of: tools/rooms/rooms/diner.py. */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'diner', use: function (r) {   // the floor safe is a friend's: nobody opens it
      RP.Use.add({ id: 'diner.safe', at: r.points.safe, r: 1, rank: 0, get label() { return RP.t('Look at the safe'); }, when: function () { return !RP.G.mission; }, fn: function () { RP.emit('sub', RP.t('Nell’s takings. There are nine thousand safes in this city. Not this one.'), 4); } });
    }, leave: function () { RP.Use.del('diner.safe'); },
    at: { x: 1969.36, z: 4405.015, yaw: -2.53253 },
    plan: [[0.88841, 0.45906, 6.161], [-0.45906, 0.88841, 19.172]] });   // (it stands square to the side street, not to its front)
})();
