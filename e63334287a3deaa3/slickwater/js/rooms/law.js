/*
 * Cole & Partners by the Exchange (RP.Rooms.all.law): lobby, lift (lift.js) and fire stair, and the sixth floor, which is nearer than it sounds. The
 * mission 'lunch-rush' (js/story/m02.js) uses its points. What it's made of: tools/rooms/rooms/law.py.
 */
(function () {
  'use strict';
  RP.Rooms.add({ id: 'law', at: { x: 998.285, z: 5488.025, yaw: 3.05428 }, stairs: [[-3.9, 10.4], [-3.9, 11.8], [-4.54, 12.3], [-4.54, 16.7], [-2.91, 16.7], [-2.91, 11.95], [-1.4, 11.9]],
    rob: { clerk: { kind: 'guest', name: 'Front desk' }, safe: { cash: [1800, 3400] }, not: ['lunch-rush'], bell: 6, staff: function () { return false; } },
    use: function (r) { r.lift = RP.Lift(r, { id: 'law', at: [-0.4, 1.6, 11.12, 12.92], down: 'liftdown', up: 'lift' }); },
    leave: function (r) { r.lift.end(); }, frame: function (r, dt) { r.lift.frame(dt); } });
})();
