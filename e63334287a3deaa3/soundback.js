/*
 * Sound comes back after the player leaves the game: answers a message, locks the phone, takes a call.
 *
 * gameshop.js, which every game loads, fetches this file, so a game needs nothing of its own.
 *
 * On an iPhone, leaving puts a page's Web Audio in the state 'interrupted'. Most games only wake a 'suspended' one, so they
 * stayed silent until they were opened again. Here 'interrupted' reads as 'suspended', so a game's own check works, and the
 * sound is woken on the way back, and again at the next touch or key, because a phone may refuse until then. Sometimes it also
 * comes back saying 'running' while its clock stands still: that is stopped and started again.
 *
 * A game that switches its own sound off (AudioContext.suspend(), in a pause for example) keeps it off: only what the game
 * last asked for is brought back.
 */
(function () {
  'use strict';
  var AC = window.AudioContext || window.webkitAudioContext;
  if (!AC || window.BackRoomSoundBack) return;
  var P = AC.prototype, resume = P.resume, suspend = P.suspend, all = [], off = new WeakSet();
  if (!resume || !suspend) return;

  // Every sound a game makes goes through one of these, so its context is known even if it was made before this file arrived.
  ['createGain', 'createOscillator', 'createBufferSource'].forEach(function (k) {
    var make = P[k]; if (!make) return;
    P[k] = function () { if (all.indexOf(this) < 0) all.push(this); return make.apply(this, arguments); };
  });
  P.suspend = function () { off.add(this); return suspend.apply(this, arguments); };
  P.resume = function () { off.delete(this); return resume.apply(this, arguments); };

  for (var o = P, d; o && !d; o = Object.getPrototypeOf(o)) d = Object.getOwnPropertyDescriptor(o, 'state');
  if (d && d.get) Object.defineProperty(P, 'state', { configurable: true, enumerable: true, get: function () { var s = d.get.call(this); return s === 'interrupted' ? 'suspended' : s; } });

  function quiet(p) { if (p && p.catch) p.catch(function () {}); return p; }
  function wake() {
    all = all.filter(function (c) { return c.state !== 'closed'; });
    all.forEach(function (c) { if (c.state !== 'running' && !off.has(c)) quiet(resume.call(c)); });
  }
  // 'running', but is it? Its clock must move.
  function stuck() {
    all.forEach(function (c) {
      if (c.state !== 'running' || off.has(c)) return;
      var t = c.currentTime;
      setTimeout(function () {
        if (document.hidden || c.state !== 'running' || off.has(c) || c.currentTime !== t) return;
        var again = function () { if (!off.has(c)) quiet(resume.call(c)); };
        suspend.call(c).then(again, again);
      }, 400);
    });
  }
  function back() { if (!document.hidden) { wake(); stuck(); } }
  document.addEventListener('visibilitychange', back);
  window.addEventListener('pageshow', back);
  ['touchend', 'pointerup', 'click', 'keydown'].forEach(function (t) { window.addEventListener(t, wake, { capture: true, passive: true }); });
  window.BackRoomSoundBack = { wake: wake };
})();
