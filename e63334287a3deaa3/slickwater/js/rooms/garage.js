/* Odell's garage on the Manhattan side, under the Manhattan Bridge, the crew's home: made by tools/rooms/rooms/garage.py. The roller door, the lights and the prompts; what the crew does here belongs to the story. */
(function () {
  'use strict';
  RP.Rooms.add({
    id: 'garage', at: { x: 1886.31, z: 4762.645, yaw: 0.61413 }, low: 3.1, lamps: [[-3.4, 3.6, -1.1, 6.5, 0.9], [0, 3.6, -1.1, 6.5, 0.9], [3.4, 3.6, -1.1, 6.5, 0.9]],
    use: function (r) {
      var p = r.points, roll = r.parts.roll0;
      RP.Use.add({ id: 'garage.roller', at: p.roller, r: 1.8, get label() { return roll.want ? RP.t('Lower the roller door') : RP.t('Raise the roller door'); }, fn: function () { roll.open(roll.want ? 0 : 1); } });
      RP.Use.add({ id: 'garage.light', at: p.light, r: 1.3, get label() { return r.ta ? RP.t('Lights off') : RP.t('Lights on'); }, fn: function () { r.light(r.ta ? 0 : 1, r.ta ? 1 : 0, 0.15); } });
    },
    leave: function () { RP.Use.del('garage.roller'); RP.Use.del('garage.light'); }
  });
})();
