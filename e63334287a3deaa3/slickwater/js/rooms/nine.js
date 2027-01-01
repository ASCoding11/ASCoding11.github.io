/*
 * Number Nine Noodle (RP.Rooms.all.nine): the shop under Fenn's roof on the corner of Bayard Street. A bowl for nine dollars makes you well again; upstairs a private room and the box Auntie counts.
 * The kitchen's back door leads to the alley of js/sets/roofs.js, the door upstairs to the roofs (a quiet way to Fenn). Its lamps go out with the set's ('lights', 'noodle'). Made of: tools/rooms/rooms/nine.py.
 */
(function () {
  'use strict';
  var PI = Math.PI, ids = [], t = 0, room = null, UP = 3.3;
  function play(n, p, g, rate) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g, rate: rate || 1 }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function spot(k, lift) { var S = RP.Sets && RP.Sets.get('noodle'), q = S && S.spot(k), f = S && { x: Math.sin(q.yaw), z: Math.cos(q.yaw) }; return q && { x: q.x + (lift ? 0 : f.x * 0.4), y: q.y != null ? q.y : 0.15, z: q.z + (lift ? 0 : f.z * 0.4), yaw: q.yaw }; }
  RP.on('lights', function (id, on) { if (id === 'noodle' && room) room.light(on ? 1 : 0.02, on ? 0.6 : 0.05, 0.3); });
  RP.Rooms.add({
    id: 'nine', at: { x: 1256.80, z: 4646.565, yaw: 0.0808 }, flights: [{ line: [[3.09, 6.75], [3.09, 11.35]], y: [0, UP] }],
    rob: { clerk: { kind: 'guest', body: 'nyf10', name: 'Auntie' }, till: { cash: [140, 310] }, snack: 9, meal: 'Eat a bowl of noodles', enjoy: 'Sit. Slurp. It means you like it.', hey: 'Kitchen is for people who can cook.', bell: 7, staff: function (q) { return q.z > 9.2 && q.x < 2.5 && q.y < 2; }, things: { box: { cash: [420, 760], sec: 1.6, label: 'Take the cash box' } } },
    use: function (r) {
      var p = r.points, d = r.parts.roofdoor; ids = []; room = r; d.lock('Locked'); r.parts.back.lock('Out to the alley');
      function use(id, u) { u.id = 'nine.' + id; ids.push(u.id); RP.Use.add(u); }
      use('alley', { at: p.backdoor, r: 1, rank: 3, get label() { return RP.t('Out to the alley'); }, fn: function () { var q = spot('door'); if (q) { play('door.open', p.backdoor, 0.5); put(q, q.yaw); } } });
      use('roof', { at: p.roofway, r: 1, rank: 3, get hold() { return d.locked ? 2.6 : 0; }, get label() { return RP.t(d.locked ? 'Pick the lock' : 'Out to the roof'); }, fn: function () { if (d.locked) { d.unlock(); play('mech.open', p.roofway, 0.6); return; } var q = spot('knock', 1); if (q) put(q, q.yaw); } });
      var k = spot('door'); if (k) use('kitchen', { at: k, r: 1.4, rank: 1, hold: 1.8, get label() { return RP.t('Pick the kitchen lock'); }, when: function () { return !RP.G.player.vehicle; }, fn: function () { play('mech.open', RP.G.player.pos, 0.5); RP.emit('crime', { kind: 'trespass', pos: RP.G.player.pos, by: RP.G.player, loud: 0 }); put(p.backdoor, r.yaw + PI); } });
    },
    leave: function () { ids.forEach(RP.Use.del); room = null; },
    frame: function (r, dt) {
      t += dt; var w = r.parts.paw; if (w) w.tilt(-0.5 + 0.5 * Math.sin(t * 3.1)); if (RP.Rooms.here !== r) return;
      for (var i = 0; i < 5; i++) { var f = r.parts['fish' + i], a = t * (0.35 + i * 0.07) + i * 1.9, c = Math.cos(a); if (f) { f.move(Math.sin(a * 2) * 0.05, Math.sin(a * 0.7 + i) * 0.04, Math.sin(a) * 0.5 - (-0.5 + i * 0.24)); f.turn(c > 0 ? 0.2 * Math.sin(a) : PI + 0.2 * Math.sin(a)); } }
    }
  });
})();
