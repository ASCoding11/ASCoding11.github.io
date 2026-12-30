/*
 * The clock loft of Grand Central (RP.High): you come in by the small door under the viaduct on 42nd Street and climb. The hands show the game's own time (from behind they go
 * round the wrong way), the wheels turn with them, and the pane at VI opens over Park Avenue. What it is made of: tools/rooms/rooms/clock.py.
 *   RP.High.open()     the pane is open     points: clock.ladder .pane .hand .milk .bench     things: 'hand' (the spare minute hand), 'milk'
 */
(function () {
  'use strict';
  var PI = Math.PI, H = RP.High = {}, DOOR = { x: 894, y: 0.15, z: 207.1 }, r = null, want = 0, look = null, t = 0, beat = 0, side = 0, ids = [];
  function play(n, p, g, rate) { if (RP.Audio && RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g, rate: rate || 1 }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = RP.G.player; p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function use(id, u) { id = 'clock.' + id; u.id = id; ids.push(id); RP.Use.add(u); }
  H.open = function () { return want > 0; };
  RP.Rooms.add({
    id: 'clock', at: { x: 894, z: 208.2, yaw: PI }, lift: 38.45, noWall: true, view: 'city', a: 1, b: 1,
    rob: { goods: 'goods', not: ['shopping-list'], things: { hand: { cash: [420, 520], sec: 1.6, label: 'Take the gilded clock hand' }, milk: { cash: [1, 1], sec: 0.4, label: 'Take the milk off the ledge' } } },
    use: function (room) {
      r = room; var p = r.points; ids = [];
      use('up', { at: DOOR, r: 1.6, hold: 1.8, get label() { return RP.t('Pick the lock and climb to the clock'); }, when: function () { return !RP.G.player.vehicle; }, fn: function () { play('mech.open', RP.G.player.pos, 0.5); RP.emit('crime', { kind: 'trespass', pos: RP.G.player.pos, by: RP.G.player, loud: 0 }); put(p.ladder, 0); } });
      use('down', { at: p.ladder, r: 1, rank: 1, get label() { return RP.t('Climb down to the street'); }, fn: function () { put(DOOR, 0); } });
      use('pane', { at: p.pane, r: 0.9, rank: 0, get label() { return RP.t(want ? 'Close the VI' : 'Open the VI'); }, fn: function () { want = want ? 0 : 1; look = null; play('creak', p.pane, 0.4, 1.3); } });
      use('look', { at: p.pane, r: 0.9, rank: 2, get label() { return RP.t('Look out'); }, when: function () { return want > 0 && t > 0.9 && !look; }, fn: function () { look = room.at(0, 0.8, 0.22); RP.Cam.yaw = 0; RP.Cam.pitch = -0.2; } });
    },
    leave: function () { ids.forEach(RP.Use.del); r = null; },
    frame: function (r, dt) {
      if (RP.Rooms.here !== r && !RP.Rooms.under()) return; var q = r.parts, h = RP.Clock.h, m = h * 2 * PI, s = Math.sin(performance.now() / 1000 * PI);   // (a pendulum of one second a beat)
      q.hour.tilt(-h / 6 * PI); q.minute.tilt(-m); q.wheel0.tilt(-m); q.wheel1.tilt(m * 2.3); q.wheel2.tilt(m * 1.6 + s * 0.02); q.pendulum.tilt(s * 0.09);
      if (t !== want) { t += Math.max(-dt * 1.4, Math.min(dt * 1.4, want - t)); q.pane.turn(1.75 * t * t * (3 - 2 * t)); }
      if (look) {   // with your head out of the VI: till you walk off, or press again
        var p = RP.G.player, c = RP.R.camera, a = RP.Cam, w; if ((p.speed || 0) > 0.6 || RP.Rooms.here !== r) look = null;
        else { w = Math.atan2(Math.sin(a.yaw), Math.cos(a.yaw)); a.yaw = w = Math.max(-0.9, Math.min(0.9, w)); a.pitch = Math.max(-0.9, Math.min(0.35, a.pitch)); c.position.set(look.x, r.fl + 0.8, look.z); c.lookAt(look.x + Math.sin(w) * Math.cos(a.pitch), r.fl + 0.8 + Math.sin(a.pitch), look.z + Math.cos(w) * Math.cos(a.pitch)); c.updateMatrixWorld(true); }
      }
      var k = s > 0 ? 1 : 0; if (k !== side) { side = k; play('mech.hammer', r.points.back, 0.12, k ? 0.8 : 0.72); }
    }
  });
})();
