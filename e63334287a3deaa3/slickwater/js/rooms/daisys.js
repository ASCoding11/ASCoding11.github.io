/*
 * Daisy's, the World's Biggest Store (tools/rooms/rooms/daisys.py): the street floor, in by the old main door on 34th Street. New clothes from the fitting rooms (RP.Locker), pearls and
 * watches under glass, a handbag somebody put down, and mannequins: stand very still among them and City Patrol walks past.  Open from eight until midnight.
 *   points: daisys.front .counter .clerk .till .fitting .pose .stand .bag .stairs .hats .case.pearls .case.watches
 */
(function () {
  'use strict';
  var PI = Math.PI, DOOR = { x: 172, y: 0.15, z: 865.6 }, ids = [], folk = [], day = null, said = 0;
  var SAYS = ['The escalators are closed. They are counting the forks.', 'We have everything, except a second one of anything.', 'If you are lost, everybody is. Meet at the scent.'];
  function P() { return RP.G.player; }
  function play(n, p, g) { if (RP.Audio.play) RP.Audio.play(n, { pos: p, gain: g }); }
  function put(q, yaw) { RP.HUD.fade(function () { var p = P(); p.pos.set(q.x, q.y, q.z); if (p.vel) p.vel.set(0, 0, 0); p.yaw = yaw; if (RP.Cam.reset) RP.Cam.reset(p); RP.Cam.yaw = yaw; }); }
  function sub(t) { RP.emit('sub', RP.t('Shop assistant') + ': ' + RP.t(t), 3.5); }
  function calm() { var s = RP.Rob && RP.Rob.state('daisys'); return !(s && (s.fear || s.alarm)); }
  function open() { return RP.Clock.h >= 8; }
  RP.Rooms.add({
    id: 'daisys', at: { x: 172, z: 855.0, yaw: PI }, lift: 56, noWall: true, a: 1, b: 0.8,
    rob: {
      clerk: { kind: 'guest', name: 'Shop assistant' }, till: { cash: [420, 780] }, cases: { pearls: [2400, 3], watches: [2900, 3.4] }, bell: 6, hey: 'You have to pay on this side!', plea: 'Take it! It is all half price anyway!',
      things: { bag: { cash: [60, 180], sec: 0.8, label: 'Take a handbag' } }
    },
    use: function (r) {
      var p = r.points; ids = []; day = null;
      function use(id, u) { u.id = 'daisys.' + id; ids.push(u.id); RP.Use.add(u); }
      use('in', { at: DOOR, r: 2, get label() { return RP.t('Go into Daisy\u2019s'); }, when: function () { return !P().vehicle; }, fn: function () {
        if (!open()) { RP.emit('sub', RP.t('Shut until eight. The mannequins are asleep.'), 2.5); return; } play('door.wood.shut', P().pos, 0.4); put(p.front, r.yaw); } });
      use('out', { at: p.front, r: 1.6, rank: 2, get label() { return RP.t('Out to 34th Street'); }, fn: function () { play('door.wood.shut', P().pos, 0.4); put(DOOR, 0); } });
      use('try', { at: p.fitting, r: 1.5, get label() { return RP.t('Try something on'); }, when: function () { return calm() && !RP.G.mission && RP.Locker && RP.Locker.may(); }, fn: function () { RP.Locker.open(); } });
      use('pose', { at: p.pose, r: 1.7, hold: 1, get label() { return RP.t('Stand very still with the mannequins'); }, when: function () { return RP.Police && RP.Police.level > 0 && !RP.Police.seen && calm(); }, fn: function () {
        RP.HUD.fade(function () { var K = RP.Police; if (K.level < 3) K.clear(); else K.hid += 25; RP.Clock.set((RP.Clock.h + 0.5) % 24); RP.emit('sub', RP.t(K.level ? 'One of them looked twice. Better do that again.' : 'Two officers walked by. One of them liked your jacket.'), 3.5); }); } });
      use('talk', { at: p.counter, r: 1.4, get label() { return RP.t('Ask the shop assistant'); }, when: function () { return calm() && !!(RP.Rob && RP.Rob.state('daisys')); }, fn: function () { sub(SAYS[said++ % SAYS.length]); } });
    },
    leave: function () { ids.forEach(RP.Use.del); home(); },
    step: function (r) {
      var here = RP.Rooms.here === r; if (here && !folk.length) seat(r); else if (!here && folk.length) home(); if (folk.length && !folk[0].hid && !calm()) folk.forEach(function (h) { h.hid = 1; h.act = 'cower'; });
    },
    frame: function (r) { var d = !(RP.night > 0.5), i; if (d === day) return; day = d; r.tb = d ? 0.8 : 0.45; for (i = 0; i < 3; i++) { r.parts['dayf' + i].show(d); r.parts['darkf' + i].show(!d); } }
  });
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    ['w0', 'w1', 'w2', 'w3', 'w4', 'w5'].forEach(function (n, i) { var q = r.points[n], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: i === 3 ? 'text' : 'stand', speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  RP.sys.add('daisys', { clear: function () { folk = []; } });
})();
