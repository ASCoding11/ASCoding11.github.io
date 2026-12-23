/*
 * The Second Kettle, a tea shop on Bayard Street, and the Golden Tree loan office over it, up the stairs behind the green door (RP.Rooms.all.loan). The office's
 * own door is locked: whoever opens it, a mission or somebody with a pick, emits `door`, 'loan' (js/story/m02.js). What it's made of: tools/rooms/rooms/loan.py.
 */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'loan', at: { x: 1351.365, z: 4639.70, yaw: 0.0750 },
    rob: { clerk: { kind: 'guest', name: 'Shopkeeper' }, till: { cash: [90, 210] }, safe: { cash: [1400, 2600] }, bell: 6, staff: function (q) { return q.z > 8 && q.x < 1.9; } } });
  RP.on('door', function (n) { var r = RP.Rooms.all.loan; if (n !== 'loan' || r.st !== 'in') return; var d = r.parts.loan; d.locked = false; d.dir = 1; d.want = 1; });
})();
