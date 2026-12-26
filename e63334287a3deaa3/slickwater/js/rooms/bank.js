/*
 * Thrift & Harbor Savings, the bank on Pine Street, round the corner from Federal Hall (RP.Rooms.all.bank). Ways in: the bronze doors; the staff door on the side street, which
 * leads by the manager's office to the vault's lobby without crossing the hall. The fuse box is just inside it. What it's made of: tools/rooms/rooms/bank.py.
 */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'bank', at: { x: 903.532, z: 5882.332, yaw: 2.97865 },
    rob: { clerk: { kind: 'guest', name: 'Teller' }, till: { cash: [500, 900] }, safe: { at: 'safe', loot: 'loot', cash: [9000, 13000] }, fuse: 'fuse', bell: 4,
      staff: function (q) { return q.z > 17.9 || q.x < -6.2; } } });
})();
