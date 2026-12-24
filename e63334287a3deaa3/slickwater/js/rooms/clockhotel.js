/*
 * The Clock Hotel's lobby (tools/rooms/rooms/clockhotel.py), a hall right through the block: in from 45th Street and out on 46th, or the other way. Whoever goes in by one door while City
 * Patrol looks for them and leaves by the other has shaken them off, unless an officer saw where. A room for the night, a shoe shine, and other people's luggage.
 *   points: clockhotel.front .back .counter .clerk .till .clock .shine .bag .lift .case.clock
 */
(function () {
  'use strict';
  var PI = Math.PI, S45 = { x: 783, y: 0.15, z: -14.2, yaw: 0 }, S46 = { x: 783, y: 0.15, z: -79.0, yaw: PI }, ids = [], folk = [], day = null, from = 0, shine = 0, said = 0;
  var SAYS = ['Good evening. The clock is right. It is everybody else who is late.', 'The elevators? Any minute now. They have been any minute now since spring.', 'Mr. Smith of Suite 1204 is still expected back.'];
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw, then) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; if (then) then(); }); }
  function sub(t) { RP.emit('sub', RP.t('Desk clerk') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('clockhotel'); return !(s && (s.fear || s.alarm)); }
  function night() { var h = RP.Clock.h; return h >= 18 || h < 6; }
  RP.Rooms.add({
    id: 'clockhotel', at: { x: 783, z: -25.6, yaw: PI }, lift: 84, noWall: true, a: 1, b: 0.8,
    rob: {
      clerk: { kind: 'guest', name: 'Desk clerk' }, till: { cash: [320, 620] }, cases: { clock: [2200, 3] }, bell: 6, hey: 'Guests stay on that side, please!', plea: 'Take it! Please, the other guests are resting!',
      things: { bag: { cash: [140, 420], sec: 1, label: 'Take somebody\u2019s suitcase' } }
    },
    use: function (r) {
      var p = r.points; ids = []; day = null;
      function use(id, u) { u.id = 'clockhotel.' + id; ids.push(u.id); RP.Use.add(u); }
      function door(id, street, inside, n, yaw) {
        use('in' + id, { at: street, r: 2, get label() { return RP.t('Go into the Clock Hotel'); }, when: function () { return !P().vehicle; }, fn: function () { from = n; play('door.wood.shut', P().pos, 0.4); put(inside, r.yaw + yaw); } });
        use('out' + id, { at: inside, r: 1.7, rank: 2, get label() { return RP.t(n === 1 ? 'Out to 45th Street' : 'Out to 46th Street'); }, fn: function () {
          var K = RP.Police, lost = K && K.level > 0 && !K.seen && from && from !== n && calm(); play('door.wood.shut', P().pos, 0.4); from = 0;
          put(street, street.yaw, function () { if (!lost) return; if (K.level < 3) { K.clear(); RP.emit('sub', RP.t('In one door and out the other. They are still watching the first one.'), 3.5); } else K.hid += 25; }); } });
      }
      door('f', S45, p.front, 1, 0); door('b', S46, p.back, 2, PI);
      use('room', { at: p.counter, r: 1.4, hold: 0.8, get label() { return RP.t(night() ? 'Take a room until morning' : 'Take a room until evening') + ' · $60'; }, when: function () { return calm() && !RP.G.mission && !(RP.Police && RP.Police.level); }, fn: function () {
        if (!RP.Cash.pay(60, 'hotel')) return; var to = night() ? 8 : 20; RP.HUD.fade(function () { RP.Clock.set(to); var w = P(); w.hp = w.maxHp || 100; sub(to === 8 ? 'Good morning. Breakfast was at seven.' : 'Good evening. You missed a very quiet afternoon.'); }); } });
      use('talk', { at: p.clock, r: 1.6, get label() { return RP.t('Ask the desk clerk the time'); }, when: function () { return calm() && !!(RP.Rob && RP.Rob.state('clockhotel')); }, fn: function () { sub(SAYS[said++ % SAYS.length]); } });
      use('shine', { at: p.shine, r: 1.4, hold: 1, get label() { return RP.t('Get a shoe shine') + ' · $6'; }, when: function () { return calm() && RP.G.time > shine && !(RP.Police && RP.Police.seen); }, fn: function () {
        if (!RP.Cash.pay(6, 'shine')) return; shine = RP.G.time + 240; RP.HUD.fade(function () { RP.Clock.set((RP.Clock.h + 0.25) % 24); var w = P(); w.hp = Math.min(w.maxHp || 100, w.hp + 20); if (RP.Sit) { var L = r.loc(p.shine.x, p.shine.z), c = r.at(-4.6, 0, L.z); RP.Sit.down({ x: c.x, y: p.shine.y + 0.48, z: c.z }, r.yaw + Math.PI / 2, p.shine, 2.5); } RP.emit('sub', RP.t('Your shoes now look better than you do.'), 3); }); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); },
    step: function (r) {
      var here = RP.Rooms.here === r; if (here && !folk.length) seat(r); else if (!here && folk.length) home(); if (folk.length && folk[0].act === 'sit' && !calm()) folk.forEach(function (h) { h.act = 'cower'; });
    },
    frame: function (r) {
      if (RP.Rooms.here !== r && !RP.Rooms.under()) return; var d = !(RP.night > 0.5), h = RP.Clock.h, i, n; for (i = 0; i < 4; i++) { r.parts['hour' + i].tilt(-h / 6 * PI); r.parts['minute' + i].tilt(-h * 2 * PI); }
      if (d === day) return; day = d; r.tb = d ? 0.8 : 0.35; for (i = 0; i < 6; i++) { n = (i < 3 ? 'f' : 'b') + i % 3; r.parts['day' + n].show(d); r.parts['dark' + n].show(!d); }
    }
  });
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    [['s0', 'sit'], ['s1', 'sit'], ['s2', 'sit'], ['w0', 'text'], ['w1', 'stand'], ['w2', 'stand']].forEach(function (a) { var q = r.points[a[0]], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: a[1], speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  RP.sys.add('clockhotel', { clear: function () { folk = []; from = 0; } });
})();
