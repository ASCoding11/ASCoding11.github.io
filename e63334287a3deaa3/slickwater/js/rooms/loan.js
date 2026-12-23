/*
 * The Second Kettle, a tea shop on Bayard Street, and the Golden Tree loan office over it, up the stairs behind the green door (RP.Rooms.all.loan). That
 * door is locked: whoever opens it, a mission or somebody with a pick, emits `door`, 'loan' (js/story/m02.js). What it's made of: tools/rooms/rooms/loan.py.
 */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'loan', at: { x: 1351.365, z: 4639.70, yaw: 0.0750 }, stairs: [[2.75, 1.3], [2.75, 9.6], [0.9, 9.6]],
    rob: { clerk: { kind: 'guest', name: 'Shopkeeper' }, till: { cash: [90, 210] }, safe: { cash: [1400, 2600] }, bell: 6, staff: function (q) { return q.z > 8 && q.x < 1.9; } },
    // picked while the room was still coming (slow Wi-Fi): the mission knows it is open, so the door is
    frame: function (r) { var m = RP.G.mission, d = r.parts.loan; if (d.locked && m && m.id === 'lunch-rush' && m.open) d.unlock(); } });
  // (the room's own doors say ('door', 'loan', name, to) whenever one of them moves: only a plain true is the lock being opened)
  RP.on('door', function (n, v) { var r = RP.Rooms.all.loan; if (n !== 'loan' || v !== true || r.st !== 'in') return; r.parts.loan.unlock(); });
})();
