/*
 * The Bureau of Records on Broadway (RP.Rooms.all.records): five windows and one clerk, a guard at the stairs, the stacks above, and a yard round the
 * corner with a fire escape to the stacks' window. What it's made of: tools/rooms/rooms/records.py. The mission 'lunch-rush' (js/story/m02.js) uses its points.
 */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'records', at: { x: 806.102, z: 5149.43, yaw: -1.6091 }, stairs: [[8.62, 1.5], [8.62, 9.1], [7.0, 9.1]],
    flights: [{ line: [[4.75, 15], [3.85, 15], [3.85, 11]], y: [0, 4.05] }],   // the fire escape in the yard, up to the stacks' window
    rob: { clerk: { kind: 'guest', name: 'Clerk' }, till: { cash: [60, 140] }, bell: 6, staff: function (q) { return q.z > 6.6 && q.x < 3.1; } } });
})();
