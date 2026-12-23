/*
 * The stacks of the Public Library: in by the door the books use, on the Bryant Park side. A page sits where the aisles meet and lets nobody wander (keep a row of shelves between you);
 * the book train goes round under the ceiling; the atlas lies in the cage. What it is made of: tools/rooms/rooms/stacks.py.
 *   points: stacks.door .counter .cagedoor .atlas .aisle .shelf, and .dov, a spot between two rows where somebody can sit and count
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 455.9, y: 0.15, z: 321 }, ids = [], L = [[3.55, 1.6], [7.9, 1.6], [7.9, 8.0], [3.55, 8.0]], AT = [4.2, 1.6], len = 2 * (7.9 - 3.55 + 8.0 - 1.6), go = 0;
  function play(n, p, g, rate) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g, rate: rate || 1 }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function crime(k) { RP.emit('crime', { kind: k, pos: RP.G.player.pos, by: RP.G.player, loud: 0 }); }
  function on(s) { var i, a, b, d; s = (s % len + len) % len; for (i = 0; i < 4; i++) { a = L[i]; b = L[(i + 1) % 4]; d = Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); if (s <= d) return [a[0] + (b[0] - a[0]) * s / d, a[1] + (b[1] - a[1]) * s / d, -i * PI / 2]; s -= d; } }
  RP.Rooms.add({
    id: 'stacks', at: { x: 457.4, z: 321, yaw: PI / 2 }, lift: 21.85, noWall: true, a: 1, b: 0.6,
    rob: { clerk: { kind: 'guest', name: 'Page' }, bell: 8, hey: 'Slips go in the tube. People go out the door.', staff: function (q) { return q.z > 1.8 && !(RP.G.mission && RP.G.mission.id === 'm09'); }, goods: 'art', things: { atlas: { cash: [2300, 3100], sec: 3, label: 'Take the atlas' } } },
    use: function (r) {
      var p = r.points, g = r.parts.cage; ids = []; g.lock('The cage is locked'); r.parts.out.lock('It opens on the park');
      function use(id, u) { u.id = 'stacks.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 1.6, hold: 2, get label() { return RP.t('Pick the lock of the book door'); }, when: function () { return !RP.G.player.vehicle; }, fn: function () { play('mech.open', RP.G.player.pos, 0.5); crime('trespass'); put(p.door, r.yaw); } });
      use('out', { at: p.door, r: 1, rank: 2, get label() { return RP.t('Out to the park'); }, fn: function () { put(DOOR, -PI / 2); } });
      use('cage', { at: p.cagedoor, r: 1.1, rank: 2, hold: 3.6, get label() { return RP.t('Pick the lock'); }, when: function () { return !!g.locked; }, fn: function () { g.unlock(); play('mech.open', p.cagedoor, 0.6); crime('burglary'); } });
    },
    leave: function () { ids.forEach(RP.Use.del); },
    frame: function (r, dt) {
      if (RP.Rooms.here !== r) return; go += dt * 0.55; for (var k = 0; k < 3; k++) { var a = on(go - k * 0.62), c = r.parts['car' + k]; c.move(a[0] - AT[0] - k * 0.62, 0, a[1] - AT[1]); c.turn(a[2]); }
    }
  });
})();
