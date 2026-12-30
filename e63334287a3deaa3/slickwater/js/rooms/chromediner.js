/*
 * The Chrome Diner on Tenth Avenue (RP.Rooms.all.chromediner), a dining car open at any hour (tools/rooms/rooms/chromediner.py). The one in the city, js/city/landmarks/chelsea-west.js,
 * gives way as a whole while the room is in (def.whole, js/rooms.js), so that its windows look out on the real street. To eat, a song on the jukebox, a coffee that lasts until morning
 * or until dark.     points: chromediner.door .counter .clerk .till .seat .juke .cook, and .s0 to .s2 in the booths
 */
(function () {
  'use strict';
  var ids = [], folk = [], song = null, songT = 0;
  function P() { return RP.G.player; }
  function calm() { var s = RP.Rob && RP.Rob.state('chromediner'); return !(s && (s.fear || s.alarm)); }
  function sub(t) { RP.emit('sub', RP.t('Night cook') + ': ' + RP.t(t), 3.5); }
  function night() { var h = RP.Clock.h; return h >= 20 || h < 6; }
  function hush() { if (song) song.stop(0.6); song = null; songT = 0; }
  // (its sound comes a few seconds after the first coin of an evening, when the file is there)
  function tune(p) { if (song || !RP.Audio.loop || RP.PlaceSound && RP.PlaceSound.ready && !RP.PlaceSound.ready('jazzdoor')) return; song = RP.Audio.loop('jazzdoor', { pos: { x: p.x, y: p.y + 1, z: p.z }, gain: 1.6, bus: 'amb', ref: 4, roll: 1, lp: 9000, fade: 0.4, rev: 0.2 }) || null; }
  RP.Rooms.add({
    id: 'chromediner', at: { x: -809.2, z: 1804.65, yaw: Math.PI / 2 }, landmark: 'empireDiner', whole: [-6.2, 6.2, -1.2, 6.0, 4.9], a: 1, b: 0.5,
    rob: {
      clerk: { kind: 'guest', name: 'Night cook' }, till: { cash: [180, 360] }, snack: 11, heal: 60, meal: 'Eat a burger', enjoy: 'You eat like somebody who ran here.', bell: 7, hey: 'This side is for people who can flip!', plea: 'Take it! Leave the pie!',
      staff: function (q) { return q.z > 3.5; }, things: { tips: { cash: [12, 30], sec: 0.6, label: 'Take the tip jar' } }
    },
    use: function (r) {
      var p = r.points; ids = [];
      function use(id, u) { u.id = 'chromediner.' + id; ids.push(u.id); RP.Use.add(u); }
      use('wait', { at: p.seat, r: 1.2, hold: 0.8, get label() { return RP.t(night() ? 'Nurse a coffee until morning' : 'Nurse a coffee until dark') + ' · $2'; }, when: function () { return calm() && !RP.G.mission && !(RP.Police && RP.Police.level); }, fn: function () {
        if (!RP.Cash.pay(2, 'coffee')) return; var to = night() ? 7 : 21; RP.HUD.fade(function () { RP.Clock.set(to); var w = P(); w.hp = Math.min(w.maxHp || 100, w.hp + 30); if (RP.Sit) RP.Sit.down(r.at(-1.95, 0, 0.95), r.yaw - Math.PI / 2, p.seat, 2.4); sub(to === 7 ? 'Good morning. You drool.' : 'That was nine refills. I counted.'); }); } });
      use('juke', { at: p.juke, r: 1.3, get label() { return RP.t('Play a song') + ' · $1'; }, when: function () { return !(songT > 0) && calm(); }, fn: function () {
        if (!RP.Cash.pay(1, 'jukebox')) return; songT = 75; tune(p.juke); if (RP.Audio.play) RP.Audio.play('ui.click', { gain: 0.4 }); } });
    },
    leave: function () { ids.forEach(RP.Use.del); hush(); home(); },
    step: function (r, dt) {
      var p = P(), near = p && Math.hypot(p.pos.x - r.x, p.pos.z - r.z) < 26; if (near && !folk.length) seat(r); else if (!near && folk.length) home();
      if (folk.length && folk[0].act === 'sit' && !calm()) folk.forEach(function (h) { h.act = 'cower'; }); if (songT > 0) { tune(r.points.juke); if ((songT -= dt || 0.033) <= 0 || !calm()) hush(); }
    }
  });
  function seat(r) {
    if (!RP.Crowd || RP.Crowd.ready && !RP.Crowd.ready()) return;
    ['s0', 's1', 's2'].forEach(function (n) { var q = r.points[n], h = q && RP.Crowd.add({ x: q.x, y: q.y, z: q.z, yaw: q.yaw, act: 'sit', speed: 0, kind: 'guest', brolly: false, carry: null }); if (h) folk.push(h); });
  }
  function home() { folk.forEach(function (h) { RP.Crowd.remove(h); }); folk = []; }
  RP.sys.add('chromediner', { clear: function () { folk = []; hush(); } });
})();
